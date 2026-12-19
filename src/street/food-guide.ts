import "./food-guide.css";
type Row={id:string;name:string;price:number;count:number|null};
const icons:Record<string,string>={
  "fish-balls":'<path d="M7 27 29 7" stroke="#59361f" stroke-width="2.2"/><g fill="#efd495" stroke="#885528"><circle cx="12" cy="22" r="4.9"/><circle cx="18" cy="16" r="5.2"/><circle cx="24" cy="11" r="4.8"/></g>',
  "kwek-kwek":'<path d="M7 28 29 8" stroke="#633321" stroke-width="2.2"/><g fill="#ec7f32" stroke="#a24024" stroke-width="1.4"><ellipse cx="12" cy="22" rx="5.4" ry="5.8"/><ellipse cx="21" cy="14" rx="6.3" ry="6.7"/></g><path d="M19 12q1-3 4-2" fill="none" stroke="#ffe0a1" stroke-linecap="round"/>',
  isaw:'<path d="M6 28 29 8" stroke="#623923" stroke-width="2.2"/><path d="M10 23c-7-6 0-13 4-7s-3 10 1 1 7-14 10-9-6 5-4 3 8-7 9-1" fill="none" stroke="#ad6137" stroke-width="3.7" stroke-linecap="round"/>',
  fries:'<path d="M11 27 27 9" stroke="#733f26" stroke-width="2"/><g stroke="#c98437" stroke-width="1.1" fill="#ffd276"><path d="m9 10 4-1 6 15-4 2z"/><path d="m16 6 4 1 2 16-4 1z"/><path d="m23 9 4 1-3 16-4-1z"/></g>',
  kikiam:'<path d="M8 28 28 7" stroke="#653820" stroke-width="2.1"/><g fill="#b46237" stroke="#713620" stroke-width="1.3"><rect x="10" y="13" width="9" height="16" rx="3.2" transform="rotate(39 14 21)"/><rect x="19" y="6" width="8" height="14" rx="3.2" transform="rotate(39 23 13)"/></g>',
};
const fallback='<path d="M6 20h24l-4 7H10z" fill="#b66d43" stroke="#86442d" stroke-width="1.4"/>';
export function mountFoodGuide(stage:HTMLElement,options:{rows:()=>Row[];mayOpen:()=>boolean;pause:()=>boolean;resume:(owned:boolean)=>void}){
  const trigger=document.createElement("button");trigger.type="button";trigger.id="food-guide-open";trigger.textContent="Food Guide";
  trigger.setAttribute("aria-haspopup","dialog");trigger.setAttribute("aria-controls","food-guide");trigger.setAttribute("aria-keyshortcuts","L");
  stage.querySelector("header nav")!.append(trigger);
  const dialog=document.createElement("dialog");dialog.id="food-guide";
  dialog.setAttribute("aria-labelledby","food-guide-title");dialog.setAttribute("aria-describedby","food-guide-help");
  const heading=document.createElement("h2");heading.id="food-guide-title";heading.textContent="Food Guide";
  const help=document.createElement("p");help.id="food-guide-help";help.textContent="Your trays, left to right. Press L or Escape to close.";
  const list=document.createElement("ol");
  const close=document.createElement("button");close.type="button";close.textContent="Done";
  const category=document.createElement("p");category.className="guide-category";
  category.textContent="BAYANIHAN / CART REFERENCE";category.setAttribute("aria-hidden","true");
  dialog.append(category,heading,help,list,close);stage.append(dialog);
  let ownedPause=false;
  function toggle(){
    if(dialog.open){dialog.close();return;}
    if(!options.mayOpen())return;
    list.replaceChildren(...options.rows().map(({id,name,price,count})=>{
      const row=document.createElement("li"),icon=document.createElement("span"),label=document.createElement("b"),details=document.createElement("small");
      icon.className="guide-icon";icon.setAttribute("aria-hidden","true");icon.innerHTML='<svg viewBox="0 0 36 36" focusable="false">'+(Object.hasOwn(icons,id)?icons[id]:fallback)+'</svg>';
      row.dataset.stock=count===null?"unknown":count===0?"out":"in";
      label.textContent=name;details.textContent="₱"+price+" · "+(count===null?"Stock unavailable":count===0?"Sold out":count+" left");
      row.append(icon,label,details);return row;
    }));
    dialog.showModal();ownedPause=options.pause();close.focus({preventScroll:true});
  }
  trigger.onclick=toggle;close.onclick=()=>dialog.close();
  dialog.onclose=()=>{
    options.resume(ownedPause);ownedPause=false;
    if(trigger.isConnected)trigger.focus({preventScroll:true});
  };
  return {get open(){return dialog.open;},toggle};
}
