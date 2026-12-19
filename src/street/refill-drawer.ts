import "./refill-drawer.css";

type Point={x:number;y:number};
export type Packet={id:string;label:string;units:number;kind:"sachet"|"bottle";point:()=>Point|null};
export type RefillTarget={id:string;label:string;point:()=>Point|null;blocked?:()=>string|null;level?:()=>number};
export type RefillDrawerOptions={
  packets:()=>readonly Packet[];targets:()=>readonly RefillTarget[];matches:(packet:string,target:string)=>boolean;
  apply:(packet:string,target:string)=>{ok:boolean;message:string};mayOpen:()=>boolean;mayApply:()=>boolean;
  onOpenChange?:(open:boolean)=>void;onCarry?:(id:string|null,point:Point|null)=>void;onHover?:(id:string|null)=>void;
  carryPoint?:()=>Point|null;
};
export function mountRefillDrawer(stage:HTMLElement,options:RefillDrawerOptions){
  const mkButton=(className:string,name:string)=>{
    const el=document.createElement("button");el.type="button";el.className=className;el.setAttribute("aria-label",name);return el;
  };
  const opener=mkButton("refill-hotspot","Open refill drawer");opener.id="refill-drawer-open";
  opener.setAttribute("aria-expanded","false");opener.setAttribute("aria-controls","refill-drawer");stage.append(opener);
  const sources=document.createElement("div");sources.id="refill-drawer";sources.hidden=true;
  sources.setAttribute("role","group");sources.setAttribute("aria-label","Physical refill packs");stage.append(sources);
  const outline=document.createElement("div");outline.className="refill-drop-targets";stage.append(outline);
  const hint=document.createElement("span");hint.className="refill-world-hint";hint.hidden=true;hint.setAttribute("aria-hidden","true");stage.append(hint);
  const status=document.createElement("output");status.className="refill-world-status";status.setAttribute("role","status");status.hidden=true;stage.append(status);
  let open=false,available=false,chosen:string|null=null,sourceFocus="",suppress=false;
  let held:{pointer:number;id:string;x:number;y:number;moved:boolean}|null=null;
  let buttons:{el:HTMLButtonElement;pack:Packet}[]=[];
  let markers:{el:HTMLButtonElement;target:RefillTarget}[]=[];
  type HintMode="hover"|"focus"|"tap"|"carry";
  let activeHint:{el:HTMLElement;text:string;point:()=>Point|null;mode:HintMode}|null=null;
  let latestHandle:Point|null=null;
  const stagePoint=(e:PointerEvent):Point=>{const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  function place(el:HTMLElement,{x,y}:Point){
    const w=el.offsetWidth/2+2,h=el.offsetHeight/2+2;
    el.style.left=Math.max(w,Math.min(stage.clientWidth-w,x))+"px";
    el.style.top=Math.max(h,Math.min(stage.clientHeight-h,y))+"px";
  }
  function refreshHint(){
    const at=activeHint?.point();hint.hidden=!at;
    if(!at||!activeHint)return;
    hint.textContent=activeHint.text;place(hint,{x:at.x,y:at.y-25});
  }
  function clearHint(el?:HTMLElement,mode?:HintMode){
    if(el&&activeHint?.el!==el||mode&&activeHint?.mode!==mode)return;
    if(activeHint)delete activeHint.el.dataset.refillLabelActive;
    activeHint=null;hint.hidden=true;options.onHover?.(null);
  }
  function showHint(el:HTMLElement,text:string,point:()=>Point|null,mode:HintMode){
    clearHint();activeHint={el,text,point,mode};el.dataset.refillLabelActive="true";refreshHint();
  }
  function brief(text:string){status.hidden=!text;status.textContent=text;}
  function updateTargets(){
    if(!open)return;
    const points=buttons.map(({pack})=>pack.point());
    buttons.forEach(({el},i)=>{
      const p=points[i];el.hidden=!p;
      if(!p)return;
      const nearest=Math.min(...points.flatMap((o,j)=>o&&i!==j?[Math.hypot(o.x-p.x,o.y-p.y)]:[]));
      el.style.setProperty("--pack-hit",Math.max(18,Math.min(46,nearest-3))+"px");place(el,p);
    });
    for(const {el,target} of markers){const p=target.point();el.hidden=!p;if(p)place(el,p);}
    refreshHint();
  }
  function setChosen(id:string|null,at:Point|null=null,focus=false){
    chosen=id;clearHint();markers=[];outline.replaceChildren();
    for(const {el,pack} of buttons)el.setAttribute("aria-pressed",String(pack.id===id));
    options.onCarry?.(id,at);
    if(id){
      for(const target of options.targets()){
        if(!options.matches(id,target.id))continue;
        const blocked=target.blocked?.(),el=mkButton("refill-world-target","Refill "+target.label+(blocked?". "+blocked:""));
        if(blocked)el.setAttribute("aria-disabled","true");
        const gauge=document.createElement("meter");gauge.min=0;gauge.max=1;gauge.value=target.level?.()??0;
        gauge.setAttribute("aria-label",target.label+" fill");el.append(gauge);
        const describe=(mode:HintMode)=>showHint(el,target.label,target.point,mode);
        el.onclick=()=>attempt(target);
        el.onpointerenter=e=>{if(e.pointerType!=="touch"&&!held)describe("hover");};
        el.onpointerleave=()=>clearHint(el,"hover");
        el.onfocus=()=>{if(!held&&el.matches(":focus-visible"))describe("focus");brief(blocked||"Place the sealed pack here.");};
        el.onblur=()=>clearHint(el,"focus");
        outline.append(el);markers.push({el,target});
      }
    }
    updateTargets();
    if(at&&markers[0])showHint(markers[0].el,markers[0].target.label,markers[0].target.point,"carry");
    if(focus&&markers[0]){markers[0].el.focus({preventScroll:true});showHint(markers[0].el,markers[0].target.label,markers[0].target.point,"focus");}
  }
  function restoreFocus(id:string){
    (buttons.find(({pack})=>pack.id===id)?.el||buttons[0]?.el||opener).focus({preventScroll:true});
  }
  function attempt(target:RefillTarget){
    if(!chosen||!open||!available||!options.mayApply())return;
    const id=chosen,blocked=target.blocked?.();
    if(!options.matches(id,target.id)||blocked){
      setChosen(null);brief(blocked?blocked+" Nothing used.":"Wrong container. Nothing used.");restoreFocus(id);return;
    }
    const result=options.apply(id,target.id);setChosen(null);
    if(result.ok)render();
    brief(result.message);restoreFocus(id);
  }
  function render(){
    buttons=[];sources.replaceChildren();
    for(const pack of options.packets()){
      if(!Number.isSafeInteger(pack.units)||pack.units<=0||!pack.point())continue;
      const b=mkButton("refill-world-source",pack.label+" "+pack.kind+", "+pack.units+" left");
      b.dataset.refillSource=pack.id;b.setAttribute("aria-pressed","false");sources.append(b);buttons.push({el:b,pack});
      const label=pack.label+" · "+pack.units+" left";
      const describe=(mode:HintMode)=>{if(!held&&!chosen){showHint(b,label,pack.point,mode);options.onHover?.(pack.id);}};
      b.onpointerenter=e=>{if(e.pointerType!=="touch")describe("hover");};
      b.onfocus=()=>{sourceFocus=pack.id;if(b.matches(":focus-visible"))describe("focus");};
      b.onpointerleave=()=>clearHint(b,"hover");b.onblur=()=>clearHint(b,"focus");
      b.onclick=e=>{
        if(suppress||!open||!options.mayApply())return;
        if(chosen===pack.id){setChosen(null);brief("Pack returned.");return;}
        setChosen(pack.id,null,e.detail===0);
        if(e.detail!==0)showHint(b,label,options.carryPoint||pack.point,"tap");
        brief("Take it to its container.");
      };
      b.onpointerdown=e=>{
        if(e.button!==0||held||!options.mayApply())return;
        if(e.pointerType==="touch"&&!chosen)describe("tap");
        e.stopPropagation();held={pointer:e.pointerId,id:pack.id,x:e.clientX,y:e.clientY,moved:false};
        b.setPointerCapture(e.pointerId);
      };
      b.onpointermove=e=>{
        if(!held||held.pointer!==e.pointerId)return;
        if(!held.moved&&Math.hypot(e.clientX-held.x,e.clientY-held.y)<6)return;
        const p=stagePoint(e);
        if(!held.moved){held.moved=true;setChosen(pack.id,p);brief("Carry it to its container.");}
        else options.onCarry?.(pack.id,p);
        e.preventDefault();e.stopPropagation();
      };
      b.onpointerup=e=>{
        if(!held||held.pointer!==e.pointerId)return;
        const moved=held.moved;held=null;if(!moved)return;
        e.preventDefault();e.stopPropagation();suppress=true;setTimeout(()=>suppress=false,0);
        const match=markers.find(({el})=>{
          if(el.hidden)return false;const r=el.getBoundingClientRect();
          return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
        });
        if(match)attempt(match.target);
        else{setChosen(null);brief("No matching container. Nothing used.");restoreFocus(pack.id);}
      };
      const cancel=()=>{if(!held)return;held=null;setChosen(null);brief("Pack returned. Nothing used.");};
      b.onpointercancel=cancel;b.onlostpointercapture=cancel;
    }
    updateTargets();
  }
  function setOpen(next:boolean){
    if(next&&(!available||!options.mayOpen())||open===next)return;
    held=null;open=next;sources.hidden=!open;stage.classList.toggle("refill-active",open);opener.setAttribute("aria-expanded",String(open));
    opener.setAttribute("aria-label",open?"Close refill drawer":"Open refill drawer");
    setChosen(null);options.onOpenChange?.(open);
    brief(open?"Pick a pack. Tap the brass handle to close.":"");
    if(open)render();else sources.replaceChildren();
  }
  function keydown(e:KeyboardEvent){
    if(e.key!=="Escape"||!open)return;
    e.preventDefault();e.stopPropagation();
    if(chosen){const id=chosen;held=null;setChosen(null);brief("Pack returned.");restoreFocus(id);}
    else{setOpen(false);opener.focus({preventScroll:true});}
  }
  function handleHint(mode:HintMode){if(!chosen)showHint(opener,open?"Close drawer":"Refill drawer",()=>latestHandle,mode);}
  opener.onclick=e=>{setOpen(!open);if(open&&e.detail===0)restoreFocus(sourceFocus);};
  opener.onpointerenter=e=>{if(e.pointerType!=="touch")handleHint("hover");};
  opener.onfocus=()=>{if(opener.matches(":focus-visible"))handleHint("focus");};
  opener.onpointerleave=()=>clearHint(opener,"hover");opener.onblur=()=>clearHint(opener,"focus");
  stage.addEventListener("keydown",keydown);
  return Object.freeze({
    updateTargets,
    setHandle(x:number,y:number){latestHandle={x,y};place(opener,latestHandle);refreshHint();},
    setAvailable(enabled:boolean){available=enabled;opener.hidden=!enabled;if(!available)setOpen(false);},
    destroy(){held=null;setOpen(false);stage.removeEventListener("keydown",keydown);opener.remove();sources.remove();outline.remove();hint.remove();status.remove();}
  });
}
