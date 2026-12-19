import {friesTray,friesPortion,basket,dips} from "./bites";
import * as T from "three";
import { createMarket } from "./market";
import { createCart } from "./cart";
import { createTray, createStick } from "./merienda";
import { createCondiments } from "./condiments";
import {createBench,createLine} from "./service";
import {Shift,hazards} from "./shift";
import { createJeepney } from "./jeepney";
import { AudioSystem } from "../systems/AudioSystem";
import "./market.css";

const foods = ["Fish balls","Kwek-kwek","Isaw","Fries"];
const prices = [10,20,15,25];
const sauces = ["Suka","Tamis","Sili"];
const lanes = [-1.71,-.57,.57,1.71];
const districts = ["Quiapo", "Binondo", "Ermita", "Sampaloc", "Intramuros"];
const dayKey = "manila-rush-street-day";
const storeKey = "manila-rush-merienda-best";
type Phase = "intro"|"choose"|"cook"|"dip"|"plate"|"serve"|"over";

export async function startStall(){
  await document.fonts.load('24px "Lilita One"');
  const canvas=document.createElement("canvas");
  const gl=canvas.getContext("webgl2",{powerPreference:"high-performance",antialias:true});
  if(!gl)throw new Error("Requires WebGL 2");
  const renderer=new T.WebGLRenderer({canvas,context:gl});
  const info=gl.getExtension("WEBGL_debug_renderer_info");
  const low=info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(38,1,.08,65);
  scene.background=new T.Color(0x86b6c0);
  scene.fog=new T.FogExp2(0xffd9bb,.035);
  const audio=new AudioSystem();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sun=new T.DirectionalLight(0xffe4be,2.06);
  sun.position.set(-6,8,4);
  const rim=new T.DirectionalLight(0xc1ebff,1.4);
  rim.position.set(4,4,-6);
  scene.add(sun,rim,new T.HemisphereLight(0xfff9ef,0xf0aa90,1.24));
  const cart=createCart(), market=createMarket();
  // The vendor sees the stainless work surface, not the sign on the public side.
  cart.rotation.y=Math.PI;
  const queue=createLine(scene), bench=createBench(scene);
  scene.add(cart,market,createCondiments());
  const jeep=createJeepney();
  jeep.position.set(-4,0,-5.4);
  scene.add(jeep);
  jeep.scale.setScalar(.9);
  const trays=lanes.map((x,i)=>{
    const tray=i===3?friesTray():createTray(i);tray.scale.x=.73;
    tray.position.set(x,1.01,.05); scene.add(tray);
    return tray;
  });
  const sticks=lanes.map((_,i)=>{
    const stick=i===3?friesPortion():createStick(i);stick.visible=false;scene.add(stick);return stick;
  });
  // Ground the props with a soft contact patch in the diffuse light under the tarp.
  const patch=document.createElement("canvas");
  patch.width=patch.height=64;
  const brush=patch.getContext("2d")!;
  const grad=brush.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,"#1b0d0baf");grad.addColorStop(1,"#251d2000");
  brush.fillStyle=grad;brush.fillRect(0,0,64,64);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(patch),transparent:true,depthWrite:false});
  function shadow(root:T.Group,w:number,h:number,y:number){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.rotation.x=-Math.PI/2;m.position.y=y;root.add(m);
  }
  trays.forEach(t=>shadow(t,2,1.4,-.006));
  queue.line.forEach(a=>shadow(a.root,1.8,1,.012));shadow(jeep,7,3,.018);

  shadow(cart,9,3.2,.018);
  const vaporCanvas=document.createElement("canvas");
  vaporCanvas.width=vaporCanvas.height=64;
  const vaporBrush=vaporCanvas.getContext("2d")!;
  const haze=vaporBrush.createRadialGradient(32,32,0,32,32,32);
  haze.addColorStop(0,"#fffcec");haze.addColorStop(1,"#fffcec00");
  vaporBrush.fillStyle=haze;vaporBrush.fillRect(0,0,64,64);
  const mist=new T.CanvasTexture(vaporCanvas);
  const steam=Array.from({length:reduced?0:12},()=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,depthWrite:false}));
    scene.add(puff);return puff;
  });
  for(const side of [-1,1]){
    const glow=new T.Sprite(new T.SpriteMaterial({map:mist,color:0xffc469,opacity:.42,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    glow.position.set(side*1.86,2.73,.53);glow.scale.setScalar(.94);scene.add(glow);
  }
  // The cart is lit by its own lamps. Keep the shaded storefronts behind it a stop darker.
  market.traverse(o=>{
    if(o instanceof T.Mesh && !Array.isArray(o.material))o.material.color.multiplyScalar(.61);
  });
  const fryer=basket();fryer.position.set(0,1.35,1.39);scene.add(fryer,dips());
  const bowls=[1.02,1.54,2.06];
  const app=document.querySelector<HTMLElement>("#app")!;
  app.innerHTML=`<main id="merienda">
    <header><div class="logotype">MANILA <span>RUSH</span></div>
      <nav><button id="mute">Sound on</button><button id="hold" hidden>Pause</button></nav>
    </header>
    <aside hidden><b id="receipt"></b><div id="totals"><span id="earnings"></span><span id="left"></span></div><div id="served"></div></aside>
    <div id="speech" aria-live="polite"><b></b><strong></strong><div><i></i></div></div>
    <button id="danger" hidden><b></b><span></span><i></i></button>
    <output id="news" hidden></output>
    <div id="prices"></div>
    <footer><div id="copy"><h1></h1><p id="prompt"></p></div>
    <div id="sauce" hidden><p></p><div id="track"><div id="zone"></div><div id="needle"></div></div></div>
    <button class="cta"></button></footer>
  </main>`;
  const get=(q:string)=>app.querySelector<HTMLElement>(q)!;
  const stage=get("#merienda"), cta=get(".cta"), meter=get("#sauce"), pause=get("#hold");
  stage.prepend(canvas);
  const speech=get("#speech"), danger=get("#danger"), news=get("#news");
  let phase:Phase="intro", paused=false, food=1, sauce=1, best=0;
  let time=0,cookStart=0,servedAt=0,speed=1,lockedUntil=0,noticeUntil=0;
  let cooked=false;
  let day=1;
  try {
    const saved=Number(localStorage.getItem(dayKey));
    if(Number.isSafeInteger(saved) && saved>0)day=saved;
  } catch { /* Play without storage. */ }
  const district=()=>districts[(day-1)%districts.length];
  let shift=new Shift(day);
  let last=performance.now();
  try {best=Number(localStorage.getItem(storeKey))||0;}catch{ /* Local storage optional */ }
  const buttons=foods.map((name,i)=>{
    const el=document.createElement("button");
    el.className="ticket";el.style.setProperty("--rot",[-3,1,-2,3][i]+"deg");
    el.innerHTML=name+" <span>₱"+prices[i]+"</span>";
    get("#prices").append(el);return el;
  });
  const copy=(heading:string,prompt:string)=>{
    get("h1").textContent=heading;get("#prompt").textContent=prompt;
  };
  function notify(text:string){
    news.hidden=false;news.textContent=text;noticeUntil=time+2.1;
  }
  function intro(){
    copy("Your cart, your shift", "Day "+day+" · "+district()+" · Earn ₱"+shift.quota+" in 60s"+(best?" · Best ₱"+best:""));
    cta.textContent="Open stall";
    get("#speech b").textContent=queue.line[0].name.toUpperCase()+" · FIRST IN LINE";
    get("#speech strong").textContent="Pabili po!";
  }
  function ticket(){
    get("#receipt").textContent=district().toUpperCase()+" · DAY "+day;
    get("#earnings").textContent="₱"+shift.sales+" / "+shift.quota;
    get("#left").textContent=Math.ceil(shift.left)+"s";
    get("#served").textContent=shift.served+" served · "+shift.lost+" left";
  }
  function next(){
    if(phase!=="intro"&&phase!=="over"){
      queue.advance();if(!side.hidden){const l=queue.line;[l[0],l[1]]=[l[1],l[0]];}shift.advance();
    }
    phase="choose"; cta.hidden=true; meter.hidden=true;
    food=shift.order===0?day%4:shift.order===1?3:(food+1+Math.floor(Math.random()*3))%4;
    sauce=shift.order===0?(day+Math.floor(day/3))%3:Math.floor(Math.random()*3);
    speed=Math.min(1.65,1+.045*shift.served+.03*(day-1));
    sticks.forEach(s=>s.visible=false);
    buttons.forEach(b=>b.classList.remove("picked"));
    speech.hidden=false;
    get("#speech b").textContent=queue.line[0].name.toUpperCase()+" · "+(queue.line.length-1)+" WAITING";
    get("#speech strong").textContent=foods[food]+", "+sauces[sauce].toLowerCase()+" po!";
    ticket();resetBatch();
  }
  function begin(){
    audio.startMusic();audio.play("order");shift=new Shift(day);queue.reset();sideIndex=0;side.hidden=true;restock=0;
    pause.hidden=false;news.hidden=true;lockedUntil=0;get("aside").hidden=false;next();last=performance.now();
  }
  function tag(label:string,id:string){
    const el=document.createElement("button");
    el.className="station";el.id=id;el.textContent=label;stage.append(el);return el;
  }
  const saucesUI=sauces.map((s,i)=>tag(s,"dip"+i));
  const pan=tag("Fryer","pan"),pay=tag("","pay"),side=tag("","side");
  pay.hidden=side.hidden=true;
  const snacks=[createStick(0),new T.Group()];
  // Caramelized turon with a folded wrapper and streaks of brown sugar.
  const roll=new T.Mesh(new T.CylinderGeometry(.068,.066,.48,8),new T.MeshStandardMaterial({color:0xe79731}));
  roll.rotation.z=1.28;snacks[1].add(roll);
  for(let i=-2;i<=2;i++){
    const band=new T.Mesh(new T.TorusGeometry(.067,.006,4,9),new T.MeshStandardMaterial({color:0x913e10}));
    band.position.y=i*.076;band.rotation.x=1.42+.24*Math.sin(i);roll.add(band);
  }
  scene.add(...snacks);
  let snack=snacks[0],sideFood="Fish balls";
  let sideIndex=0,sideTime=0,runner=false,restock=0;
  const sideGuest=()=>queue.line[1];
  function sideOrder(dt:number){
    if(side.hidden){
      if(shift.elapsed<[5,18,32,45][sideIndex] || sideIndex>=4 || sideGuest().exit)return;
      snack=snacks[sideIndex%2];sideFood=sideIndex%2?"Turon":"Fish balls";
      side.hidden=false;sideTime=7;runner=(sideIndex++ + day)%2===0;
      side.classList.remove("runner");audio.play("order");
    }
    sideTime-=dt;
    const leaving=runner&&sideTime<4;
    side.classList.toggle("runner",leaving);
    side.textContent=sideGuest().name+" · "+(leaving?"Hoy! Bayad po!":runner?"Ako na! "+sideFood:sideFood+" · Take ₱10")+" ("+Math.ceil(sideTime)+")";
    if(sideTime<=0){
      notify(runner?"Takbo! Unpaid "+sideFood:"Missed the payment");
      shift.lost++;shift.streak=0;queue.advance(1);side.hidden=true;ticket();
    }
  }
  side.onclick=()=>{
    if(paused||side.hidden)return;
    if(runner&&sideTime>=4){notify("Watch for the money…");return;}
    if(runner){runner=false;sideTime=4;audio.play("ding");notify("Ay, oo nga pala!");sideOrder(0);return;}
    shift.sales+=10;shift.served++;ticket();side.hidden=true;
    audio.play("cash");notify("Self-serve · +₱10");queue.advance(1);
  };
  function collect(){
    if(paused||phase!=="serve")return;
    const amount=shift.sell(prices[food],cooked);
    audio.play(cooked?"combo":"cash");notify("Salamat! +₱"+amount);
    next();
  }
  pay.onclick=collect;
  let pointer=-1,dx=0,dy=0,grabX=0,grabY=0;
  function cancel(){
    pointer=-1;sticks.forEach(s=>s.scale.setScalar(1));
    stage.classList.remove("dragging");
  }
  function resetBatch(){
    cancel();phase="choose";pay.hidden=meter.hidden=true;
    sticks.forEach(s=>s.visible=false);
    buttons.forEach((b,i)=>b.classList.toggle("picked",i===food));
    pan.textContent=food===2?"Grill":food===3?"Fry basket":"Fryer";
    copy("Drag "+foods[food]+" to the "+pan.textContent.toLowerCase(),"Lift when golden, then drag to "+sauces[sauce]+".");
  }
  function action(){
    if(!paused&&(phase==="intro"||phase==="over"))begin();
  }
  function respond(){
    if(paused||!shift.incident||danger.hidden)return;
    if(shift.incident==="thief")lockedUntil=time+3;
    notify(shift.resolve(true)!);danger.hidden=true;audio.play("ding");
  }
  danger.onclick=respond;
  function hold(){
    if(phase==="intro"||phase==="over")return;
    cancel();
    paused=!paused;pause.textContent=paused?"Resume":"Pause";
    if(paused)audio.stopMusic();else {last=performance.now();audio.startMusic();}
    stage.classList.toggle("paused",paused);
  }
  pause.onclick=hold;
  cta.onclick=action;
  get("#mute").onclick=()=>get("#mute").textContent=audio.toggleMuted()?"Muted":"Sound on";
  document.addEventListener("visibilitychange",()=>{if(document.hidden && !paused)hold();});
  window.addEventListener("keydown",e=>{
    if(e.repeat)return;
    if(e.key==="Escape")hold();
    if(e.code==="Space"){e.preventDefault();action();}
    if(e.code==="KeyF")respond();
  });
  const project=(x:number,y:number,z:number)=>{
    const p=new T.Vector3(x,y,z).project(camera);
    return [(p.x+1)*stage.clientWidth/2,(1-p.y)*stage.clientHeight/2];
  };
  function position(el:HTMLElement,x:number,y:number,z:number){
    const [a,b]=project(x,y,z);el.style.left=a+"px";el.style.top=b+"px";
  }
  function near(x:number,y:number,z:number,w:number,h:number){
    const [a,b]=project(x,y,z), scale=project(1,y,z)[0]-stage.clientWidth/2;
    return Math.abs(dx-a)<Math.max(20,w*scale)&&Math.abs(dy-b)<Math.max(24,h*scale);
  }
  const atPan=()=>near(0,1.35,1.39,.71,.4);
  const atBowl=(i:number)=>near(bowls[i],1.19,1.43,.29,.38);
  const guest=()=>near(0,1.88,-1.15,.59,.72);
  function move(e:PointerEvent){
    const rect=stage.getBoundingClientRect();dx=e.clientX-rect.left;dy=e.clientY-rect.top;
  }
  stage.addEventListener("pointerdown",e=>{
    if(paused||pointer>=0||e.button!==0||phase==="intro"||phase==="over")return;
    const el=e.target as HTMLElement;
    if(el.closest("button:not(.ticket):not(.station),#pay,#side"))return;
    move(e);
    if((shift.incident==="thief"||shift.incident==="snatch")&&
      (near(bench.thief.root.position.x,1.9,-1.14,.51,.57)||near(-1.68,1.22,1.33,.63,.32))){respond();return;}
    if(!side.hidden&&near(1.06,1.86,-1.69,.45,.59)){side.click();return;}
    if(phase==="serve"&&guest()){collect();return;}
    if(phase==="choose"){
      const i=buttons.findIndex((b,j)=>b.contains(el)||near(lanes[j],1.26,.05,.55,.42));
      if(i<0)return;
      if(i!==food){notify("Pabili ng "+foods[food]+" po!");return;}
      if(time<restock)return;
    }else if(phase==="cook"){
      if(!atPan())return;
      if((time-cookStart)*speed<1){notify("Hilaw pa! Wait for gold.");return;}
      cooked=(time-cookStart)*speed<=2.7;
      phase="dip";meter.hidden=true;copy("Dip in "+sauces[sauce],"Release over the matching bowl.");
    }else if(phase==="dip"?!atPan():phase==="plate"?!atBowl(sauce):true)return;
    grabX=dx;grabY=dy;pointer=e.pointerId;stage.setPointerCapture(pointer);
    stage.classList.add("dragging");
  });
  stage.onpointermove=e=>{if(pointer===e.pointerId)move(e);};
  stage.onpointercancel=e=>{if(pointer===e.pointerId)cancel();};
  stage.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    move(e);cancel();
    if(Math.hypot(dx-grabX,dy-grabY)<8)return;
    if(phase==="choose"&&atPan()){
      phase="cook";cookStart=time;meter.hidden=false;audio.play("sizzle");
      get("#zone").style.cssText="left:20%;width:34%";
      copy(food===2?"Watch the grill":"Watch the oil","Drag to "+sauces[sauce]+" when ready.");
    }else if(phase==="dip"){
      const nearest=bowls.map(x=>Math.abs(dx-project(x,1.19,1.43)[0]));
      if(!atBowl(sauce)||nearest[sauce]!==Math.min(...nearest)){notify("Sa "+sauces[sauce]+" po!");return;}
      pan.textContent="Ready";phase="plate";audio.play("clean");servedAt=time;
      copy("Drag from "+sauces[sauce]+" to "+queue.line[0].name,"Hand over the food across the counter.");
    }else if(phase==="plate"&&guest()){
      phase="serve";servedAt=time;audio.play("ding");
      pay.hidden=false;pay.textContent="Take ₱"+(prices[food]+(cooked?10:0)+(cooked&&shift.streak>=2?5:0));
      get("#speech strong").textContent="Bayad po!";
      copy("Collect payment","Tap the money before they leave.");
    }
  };
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    camera.aspect=w/h;camera.fov=Math.max(37,2*Math.atan(.62/camera.aspect)*180/Math.PI);
    camera.position.set(0,3.55,5.05);camera.lookAt(0,1.28,0);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,(low?880:2100)/w));
    renderer.setSize(w,h,false);
    position(pan,0,1.17,1.69);position(pay,0,1.55,-.85);position(side,1.57,1.29,-1.55);
    saucesUI.forEach((b,i)=>position(b,bowls[i],1.06,1.65));
    buttons.forEach((el,i)=>{
      const p=new T.Vector3(lanes[i],1,.7).project(camera);
      el.style.left=(p.x+1)*50+"%";el.style.top=(1-p.y)*50+"%";
    });
  }
  window.addEventListener("resize",resize);
  resize();intro();
  function placeStick(){
    const stick=sticks[food],p=stick.position;
    const dragging=pointer>=0;
    const active=phase!=="over"&&phase!=="intro";
    fryer.visible=active&&food===3;
    queue.line.forEach((a,i)=>a.setMood(!i&&active&&phase!=="serve"?T.MathUtils.clamp(1.6-2*shift.patience/shift.limit,0,1):0,
      i===0?phase==="serve":i===1&&!side.hidden&&!runner));
    snacks.forEach(s=>s.visible=s===snack&&!side.hidden);
    if(snack.visible){
      snack.position.copy(sideGuest().root.position).add(new T.Vector3(.21,1.64,.57));
      snack.rotation.set(.35,1.1,.2);
    }
    trays.forEach((t,i)=>t.visible=i!==food||time>=restock||!active);
    bench.tongs.visible=false;
    stick.visible=active&&(dragging||phase!=="choose");
    stick.rotation.set(0,food===3?0:1.57,0);
    if(dragging){
      p.set(2*dx/stage.clientWidth-1,1-2*dy/stage.clientHeight,.5).unproject(camera);
      p.sub(camera.position).normalize().multiplyScalar(3.2).add(camera.position);
      stick.scale.setScalar(.78);
    }else if(phase==="plate"){
      p.set(bowls[sauce],1.32+.08*Math.cos((time-servedAt)*7),1.43);
      stick.rotation.set(food===3?0:-1.18,0,.15);
    }else if(phase==="serve"){
      p.set(.27,1.55,-.65);
    }else p.set(0,1.43+.015*Math.sin(time*12),1.39);
  }
  function closeShift(){
    cancel();pay.hidden=side.hidden=true;
    phase="over";pause.hidden=true;meter.hidden=true;cta.hidden=false;
    danger.hidden=true;news.hidden=true;speech.hidden=true;shift.incident=null;
    const passed=shift.sales>=shift.quota;
    best=Math.max(best,shift.sales);
    if(passed)day++;
    try{localStorage.setItem(dayKey,String(day));localStorage.setItem(storeKey,String(best));}catch{/* Session only */}
    cta.textContent=passed?"Start day "+day:"Retry day "+day;
    audio.stopMusic();audio.play("ding");
    copy("Kita today · ₱"+shift.sales,shift.served+" served · "+shift.stopped+" saves · "+(passed?"Next stop: ":"Try again in ")+district());
    sticks.forEach(s=>s.visible=false);buttons.forEach(b=>b.classList.remove("picked"));
    get("aside").hidden=true;
  }
  function updateShift(dt:number){
    const previous=shift.incident;
    const miss=shift.tick(dt,phase!=="serve");
    if(!shift.left){closeShift();return;}
    if(miss){notify(miss);audio.play("burn");ticket();}
    if(miss&&previous==="snatch"){restock=time+2;if(phase!=="serve")resetBatch();notify("Naku! Restocking for 2 seconds.");}
    sideOrder(dt);
    if(shift.incident){
      const event=hazards[shift.incident];
      if(danger.hidden){
        news.hidden=true;danger.hidden=false;audio.play("order",1.5);
        get("#danger b").textContent=event.title;
        get("#danger span").textContent=event.action+"  [F]";
      }
      get("#danger i").style.width=100*shift.remaining/shift.duration+"%";
    }else danger.hidden=true;
    get("#left").textContent=Math.ceil(shift.left)+"s";
    const ratio=phase==="serve"?Math.max(0,1-(time-servedAt)/6):shift.patience/shift.limit;
    get("#speech i").style.width=ratio*100+"%";
    get("#speech i").style.background=ratio<.28?"#ec4937":"#158365";
    if(phase!=="serve" && ratio<.32)get("#speech b").textContent=queue.line[0].name.toUpperCase()+" · GUTOM NA AKO!";
    if(!ratio){
      notify(queue.line[0].name+" left the line.");audio.play("walkout");
      shift.lost++;shift.streak=0;next();
    }
    if(phase==="cook"){
      const t=(time-cookStart)*speed;
      get("#needle").style.left=Math.min(99,t*20)+"%";
      get("#sauce p").textContent=t<1?"Cooking…":t<=2.7?"Golden! Drag now · +₱10":"Quick, before it burns!";
      pan.textContent=t<1?"Sizzle…":t<=2.7?"Golden!":"Lift now!";
      if(t>=5){resetBatch();audio.play("burn");notify("Sunog! Try a fresh batch.");}
    }
  }
  function animate(now:number){
    const dt=Math.min(.15,Math.max(0,(now-last)*.001));last=now;
    if(!paused){
      time+=dt;
      if(phase!=="intro" && phase!=="over")updateShift(dt);
      if(time>noticeUntil || shift.incident)news.hidden=true;
      queue.update(dt,time,phase==="serve",reduced);
      bench.grate.visible=food===2 && (phase==="cook"||phase==="choose");
      bench.update(dt,time,phase==="cook",shift.incident??"",time<lockedUntil);
      placeStick();
      if(!reduced){
        steam.forEach((p,i)=>{
          const u=(time*.55+i*.217)%1;
          p.position.set(lanes[i%4]+Math.sin(i*12.3)*.45+.08*Math.sin(time*3+i),1.36+u*.7,.2);
          p.scale.set(.16+.19*u,.21+.49*u,1);p.material.opacity=.19*Math.sin(u*Math.PI);
        });
        jeep.position.x=((time*1.85+7)%28)-14;
      }
    }
    if(!paused)renderer.render(scene,camera);
  }
  renderer.setAnimationLoop(animate);
}
