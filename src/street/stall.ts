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

const foods = ["Fish balls","Kwek-kwek","Isaw"];
const prices = [10,20,15];
const sauces = ["Suka","Tamis","Sili"];
const lanes = [-1.51,0,1.51];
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
    const tray=createTray(i);
    tray.position.set(x,1.01,.05); scene.add(tray);
    return tray;
  });
  const sticks=lanes.map((_,i)=>{
    const stick=createStick(i);stick.visible=false;scene.add(stick);return stick;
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
  const jars=[[2.49,.024],[2.50,.426],[2.96,.327]];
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
  let shownNeedle=0, last=performance.now(), zone=.5;
  try {best=Number(localStorage.getItem(storeKey))||0;}catch{ /* Local storage optional */ }
  const buttons=foods.map((name,i)=>{
    const el=document.createElement("button");
    el.className="ticket";el.style.setProperty("--rot",[-3,1,-2][i]+"deg");
    el.innerHTML=name+" <span>₱"+prices[i]+"</span>";
    el.onclick=()=>pick(i);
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
      queue.advance();shift.advance();
    }
    phase="choose"; cta.hidden=true; meter.hidden=true;
    food=shift.order===0?day%3:(food+1+Math.floor(Math.random()*2))%3;
    sauce=shift.order===0?(day+Math.floor(day/3))%3:Math.floor(Math.random()*3);
    speed=Math.min(1.65,1+.045*shift.served+.03*(day-1));
    sticks.forEach(s=>s.visible=false);
    buttons.forEach(b=>b.classList.remove("picked"));
    speech.hidden=false;
    get("#speech b").textContent=queue.line[0].name.toUpperCase()+" · "+(queue.line.length-1)+" WAITING";
    get("#speech strong").textContent=foods[food]+", "+sauces[sauce].toLowerCase()+" po!";
    ticket();copy("Cook the order","Tap the requested tray or press 1, 2 or 3.");
  }
  function begin(){
    audio.startMusic();audio.play("order");shift=new Shift(day);queue.reset();
    pause.hidden=false;news.hidden=true;lockedUntil=0;get("aside").hidden=false;next();last=performance.now();
  }
  function timing(verb:string){
    meter.hidden=false;cta.hidden=false;cta.textContent=verb;
    get("#zone").style.left=(zone-.135)*100+"%";get("#needle").style.left="0%";shownNeedle=0;
    cookStart=time;
  }
  function pick(i:number){
    if(paused||phase!=="choose")return;
    if(i!==food){
      audio.play("click",.6);notify(queue.line[0].name+" asked for "+foods[food]);return;
    }
    audio.play("sizzle");phase="cook";buttons[i].classList.add("picked");sticks[i].visible=true;
    zone=[.4,.55,.68][i];timing("Lift");
    get("#sauce p").textContent="Lift in green for a perfect cook";
    copy(food===2?"Grill the isaw":"Fry the skewer","Tap Lift or press Space");
  }
  function action(){
    if(paused)return;
    if(phase==="intro"||phase==="over"){begin();return;}
    if(time-cookStart<.16)return;
    const hit=Math.abs(shownNeedle-zone)<=.135;
    if(phase==="cook"){
      cooked=hit;phase="dip";zone=[.24,.5,.76][sauce];timing("Dip");
      audio.play(hit?"ding":"click");
      get("#sauce p").textContent=sauces[sauce]+" · Dip in green";
      copy(hit?"Golden!":"Ready to dip",hit?"Time the dip for +₱10":"Tap Dip or press Space");
    }else if(phase==="dip"){
      cooked=cooked&&hit;
      phase="plate";servedAt=time;meter.hidden=true;cta.hidden=true;
      cta.textContent="Serve "+queue.line[0].name;
      audio.play("clean");
      copy("Order up!","Tap the customer or press Serve.");
    }else if(phase==="plate" && time-servedAt>=.7){
      const perfect=cooked;
      const amount=shift.sell(prices[food],perfect);
      servedAt=time;phase="serve";cta.hidden=true;meter.hidden=true;ticket();
      get("#speech strong").textContent=perfect?"Ang sarap!":"Salamat!";
      audio.play(perfect?"combo":"cash");
      copy("Sold · +₱"+amount,shift.streak>=3?"Perfect streak · extra ₱5":perfect?"Perfect cook and dip!":"Handing over the skewer");
    }
  }
  function respond(){
    if(paused||!shift.incident||danger.hidden)return;
    if(shift.incident==="thief")lockedUntil=time+3;
    notify(shift.resolve(true)!);danger.hidden=true;audio.play("ding");
  }
  danger.onclick=respond;
  function hold(){
    if(phase==="intro"||phase==="over")return;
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
    if(/^[123]$/.test(e.key))pick(Number(e.key)-1);
  });
  const ray=new T.Raycaster();
  canvas.onpointerdown=e=>{
    ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
    if(shift.incident==="thief" && ray.intersectObjects([bench.cash,bench.thief.root],true).length){
      respond();return;
    }
    if(phase==="plate" && ray.intersectObjects([queue.line[0].root,bench.plate],true).length){
      action();return;
    }
    const hit=ray.intersectObjects(trays,true)[0];if(!hit)return;
    let o=hit.object;while(o.parent && o.parent!==scene)o=o.parent;
    const i=trays.indexOf(o as T.Group);if(i>=0)pick(i);
  };
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    camera.aspect=w/h;camera.fov=Math.max(37,2*Math.atan(.57/camera.aspect)*180/Math.PI);
    camera.position.set(0,3.55,5.05);camera.lookAt(0,1.28,0);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,(low?880:2100)/w));
    renderer.setSize(w,h,false);
    buttons.forEach((el,i)=>{
      const p=new T.Vector3(lanes[i],1,.7).project(camera);
      el.style.left=(p.x+1)*50+"%";el.style.top=(1-p.y)*50+"%";
    });
  }
  window.addEventListener("resize",resize);
  resize();intro();
  function placeStick(){
    const stick=sticks[food],p=stick.position;
    const [x,z]=jars[sauce];
    const u=T.MathUtils.smoothstep(time-cookStart,0,.5);
    if(phase==="cook"){
      p.set(lanes[food]*(1-u),1.57+.4*Math.sin(u*Math.PI)-.15*u,1.39*u);
      stick.rotation.set(0,1.57*u,0);
    }else if(phase==="dip"){
      p.set(x*u,1.42+.56*Math.sin(u*2.25),T.MathUtils.lerp(1.39,z,u));
      stick.rotation.set(-1.57*u,1.57*(1-u),0);
    }else if(phase==="plate"){
      const t=Math.min(1,(time-servedAt)/.7);
      const pass=T.MathUtils.smoothstep(t,.33,1);
      p.set(T.MathUtils.lerp(x,1.63,pass),1.86-.31*Math.sin(Math.min(t/.36,1)*Math.PI)-.67*pass,T.MathUtils.lerp(z,1.43,pass));
      stick.rotation.set(-1.57*(1-pass),1.57*pass,0);
      cta.hidden=t<1;
    }else if(phase==="serve"){
      const t=T.MathUtils.smoothstep(time-servedAt,0,.86);
      p.set(1.63*(1-t),1.19+.38*t+.75*Math.sin(t*Math.PI),1.43-2.19*t);
      stick.rotation.set(0,1.57,0);
    }
    if(stick.visible)bench.tongs.position.copy(p);
    else bench.tongs.position.set(.84,1.24,1.69);
  }
  function closeShift(){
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
    const miss=shift.tick(dt,phase!=="serve");
    if(!shift.left){closeShift();return;}
    if(miss){notify(miss);audio.play("burn");ticket();}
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
    const ratio=shift.patience/shift.limit;
    get("#speech i").style.width=ratio*100+"%";
    get("#speech i").style.background=ratio<.28?"#ec4937":"#158365";
    if(!shift.patience){
      notify(queue.line[0].name+" left the line.");audio.play("walkout");
      shift.lost++;shift.streak=0;next();
    }
    if(phase==="cook"||phase==="dip"){
      const t=(time-cookStart)*speed*(phase==="cook"?.8:1);
      shownNeedle=1-Math.abs(1-t%2);
      get("#needle").style.left=shownNeedle*99+"%";
      if(phase==="cook" && t>3.6 && !shift.incident){
        phase="choose";meter.hidden=true;cta.hidden=true;sticks[food].visible=false;
        buttons[food].classList.remove("picked");audio.play("burn");
        copy("Burnt batch","Pick a fresh skewer and lift it sooner.");
      }
    }
    if(phase==="serve" && time-servedAt>=.94){next();audio.play("order");}
  }
  function animate(now:number){
    const dt=Math.min(.15,Math.max(0,(now-last)*.001));last=now;
    if(!paused){
      time+=dt;
      if(phase!=="intro" && phase!=="over")updateShift(dt);
      if(time>noticeUntil || shift.incident)news.hidden=true;
      queue.update(dt,time,phase==="serve",reduced);
      bench.grate.visible=food===2 && phase==="cook";
      bench.update(dt,time,phase==="cook",shift.incident??"",time<lockedUntil);
      placeStick();
      if(!reduced){
        steam.forEach((p,i)=>{
          const u=(time*.55+i*.217)%1;
          p.position.set(lanes[i%3]+Math.sin(i*12.3)*.45+.08*Math.sin(time*3+i),1.36+u*.7,.2);
          p.scale.set(.16+.19*u,.21+.49*u,1);p.material.opacity=.19*Math.sin(u*Math.PI);
        });
        jeep.position.x=((time*1.85+7)%28)-14;
      }
    }
    if(!paused)renderer.render(scene,camera);
  }
  renderer.setAnimationLoop(animate);
}
