export type ObjectLabel = {element: HTMLElement; text: string; x: number; y: number; halfW: number; halfH: number};
type Options={read:()=>readonly ObjectLabel[]; blocked:()=>boolean};
const EXCLUDED="button:not([data-object-anchor]),a,dialog,header,footer,#refill-drawer,.refill-target,.refill-drawer-handle,.refill-handle,.refill-hotspot,.refill-world-source,.refill-world-target,.refill-drop-targets";

export function mountObjectLabels(stage:HTMLElement,{read,blocked}:Options){
  const label=document.createElement("span");
  label.className="object-hover-label";
  label.setAttribute("aria-hidden","true");
  label.hidden=true;
  stage.append(label);
  const events=new AbortController();
  const opts={capture:true,signal:events.signal} as const;
  let mode:"pointer"|"keyboard"="pointer";
  let start:{id:number;x:number;y:number}|null=null;
  let expiration:number|undefined;
  function hide(){
    label.hidden=true;
    if(expiration!==undefined)window.clearTimeout(expiration);
    expiration=undefined;
  }
  function show(value:ObjectLabel){
    hide();
    if(blocked()||value.element.hidden)return;
    label.textContent=value.text;
    label.hidden=false;
    const w=stage.clientWidth,h=stage.clientHeight,pad=6;
    const tw=label.offsetWidth,th=label.offsetHeight;
    const x=Math.min(w-pad-tw,Math.max(pad,value.x-tw/2));
    const desired=value.y-th-6;
    const y=Math.min(h-pad-th,Math.max(pad,desired>=pad?desired:value.y+6));
    label.style.left=x+"px";label.style.top=y+"px";
  }
  function choose(e:PointerEvent){
    if(blocked()||!(e.target instanceof Element)||e.target.closest(EXCLUDED))return;
    const bounds=stage.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
    let best:ObjectLabel|undefined,rank=Infinity;
    for(const v of read()){
      if(v.element.hidden)continue;
      const dx=(x-v.x)/v.halfW,dy=(y-v.y)/v.halfH;
      if(Math.abs(dx)>1||Math.abs(dy)>1)continue;
      const dist=dx*dx+dy*dy;
      if(dist<rank){best=v;rank=dist;}
    }
    return best;
  }
  stage.addEventListener("pointermove",e=>{
    if(start||e.buttons!==0||e.pointerType==="touch"){
      if(start&&Math.hypot(start.x-e.clientX,start.y-e.clientY)>9){start=null;hide();}
      return;
    }
    mode="pointer";
    const entry=choose(e);if(entry)show(entry);else hide();
  },opts);
  stage.addEventListener("pointerdown",e=>{
    mode="pointer";
    if(e.isPrimary&&e.button===0)start={id:e.pointerId,x:e.clientX,y:e.clientY};
    hide();
  },opts);
  stage.addEventListener("pointerup",e=>{
    if(start?.id!==e.pointerId)return;
    const wasTap=Math.hypot(start.x-e.clientX,start.y-e.clientY)<=9;
    start=null;
    if(!wasTap)return hide();
    const entry=choose(e);if(!entry)return hide();
    show(entry);
    if(e.pointerType==="touch")expiration=window.setTimeout(hide,2000);
  },opts);
  stage.addEventListener("pointercancel",()=>{start=null;hide();},opts);
  // Do not capture descendant pointerleave: only leaving the actual stage should clear.
  stage.addEventListener("pointerleave",()=>{if(mode==="pointer"&&expiration===undefined){start=null;hide();}},{signal:events.signal});
  stage.addEventListener("keydown",e=>{
    if(e.key==="Tab"){mode="keyboard";hide();}
    if(e.key==="Escape")hide();
  },opts);
  stage.addEventListener("focusin",e=>{
    if(mode!=="keyboard")return;
    const entry=read().find(v=>v.element===e.target);
    if(entry)show(entry);else hide();
  },opts);
  stage.addEventListener("focusout",()=>{if(mode==="keyboard")hide();},opts);
  window.addEventListener("blur",hide,{signal:events.signal});
  window.addEventListener("resize",hide,{signal:events.signal});
  return {clear:hide,destroy(){events.abort();hide();label.remove();}};
}
