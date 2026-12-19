import {CONDIMENT_LABELS,type CondimentId,type CondimentLevels} from "./condiment-levels";
const spoken=(f:number)=>f===0?"Empty":f===1?"Full":f<=.34?"Low":f<=.68?"Part filled":"Mostly full";

export function mountCondimentRefill(root:HTMLElement, levels:CondimentLevels){
  const panel=document.createElement("section");panel.setAttribute("aria-label","Refill condiments");
  panel.className="condiment-refill";
  panel.style.cssText="pointer-events:auto;display:flex;align-items:center;gap:.35em;flex-wrap:wrap";
  const select=document.createElement("select");select.setAttribute("aria-label","Container to refill");
  const keys=Object.keys(CONDIMENT_LABELS) as CondimentId[];
  for(const lane of ["player","customer"] as const){
    const set=document.createElement("optgroup");set.label=lane==="player"?"Your counter":"Customer counter";
    keys.filter(k=>k.startsWith(lane+":")).forEach(id=>{
      const o=document.createElement("option");o.value=id;o.textContent=CONDIMENT_LABELS[id];set.append(o);
    });
    select.append(set);
  }
  const meter=document.createElement("meter");meter.min=0;meter.max=1;
  meter.style.width="3em";
  const status=document.createElement("output");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  const button=document.createElement("button");button.type="button";button.textContent="Refill";
  let allowed=true;
  const selected=()=>select.value as CondimentId;
  function refresh(){
    const id=selected(), f=levels.level(id);
    meter.value=f;
    meter.setAttribute("aria-label",CONDIMENT_LABELS[id]+" fill");
    meter.setAttribute("aria-valuetext",spoken(f));
    button.disabled=!allowed||f===1;
  }
  select.onchange=()=>{status.textContent="";refresh();};
  button.onclick=()=>{
    const id=selected();
    if(allowed&&levels.refill(id))status.textContent=CONDIMENT_LABELS[id]+" refilled.";
    refresh();
  };
  const off=levels.subscribe(id=>{if(id===selected())refresh();});
  panel.append(select,meter,button,status);root.append(panel);refresh();
  return Object.freeze({
    choose(id:CondimentId){if(keys.includes(id)){select.value=id;status.textContent="";refresh();}},
    setAvailable(available:boolean){allowed=available;select.disabled=!available;refresh();},
    destroy(){off();panel.remove();}
  });
}
