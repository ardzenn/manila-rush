import * as T from "three";
import { createMarket } from "./market";
import { createCart } from "./cart";
import { createTray, createStick } from "./merienda";
import { createCondiments } from "./condiments";
import { createActor } from "./cast";
import { createJeepney } from "./jeepney";
import { AudioSystem } from "../systems/AudioSystem";
import "./market.css";

const foods = ["Fish balls","Kwek-kwek","Isaw"];
const prices = [10,20,15];
const sauces = ["Suka","Tamis","Sili"];
const actors = ["office_worker","estudyante","balikbayan","jeepney_driver","tita_lola"];
const lanes = [-1.51,0,1.51];
const districts = ["Quiapo", "Binondo", "Ermita", "Sampaloc", "Intramuros"];
const dayKey = "manila-rush-street-day";
const storeKey = "manila-rush-merienda-best";
type Phase = "intro"|"choose"|"dip"|"serve"|"over";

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
  const cart=createCart(), market=createMarket(), vendor=createActor("vendor");
  vendor.root.position.set(.27,0,-.88);vendor.root.scale.setScalar(1.32);
  scene.add(cart,market,vendor.root,createCondiments());
  const jeep=createJeepney();
  jeep.position.set(-4,0,-5.4);
  scene.add(jeep);
  jeep.scale.setScalar(.9);
  const crowd=actors.map((kind,i)=>{
    const a=createActor(kind);
    a.root.position.set(i*2.5-5,0,-2.4-i%2*.45);
    a.root.rotation.y=i%2?-1.38:1.35;
    scene.add(a.root);return a;
  });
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
  crowd.forEach(a=>shadow(a.root,1.8,1,.012));shadow(jeep,7,3,.018);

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
    <aside hidden><b id="receipt"></b><h2></h2><div id="sawsawan"></div><div id="totals"><span id="earnings"></span><span id="left"></span></div></aside>
    <div id="prices"></div>
    <footer><div id="copy"><h1></h1><p id="prompt"></p></div>
    <div id="sauce" hidden><p></p><div id="track"><div id="zone"></div><div id="needle"></div></div></div>
    <button class="cta"></button></footer>
  </main>`;
  const get=(q:string)=>app.querySelector<HTMLElement>(q)!;
  const stage=get("#merienda"), cta=get(".cta"), meter=get("#sauce"), pause=get("#hold");
  stage.prepend(canvas);
  let phase:Phase="intro", paused=false, count=0, food=1, sauce=1, pesos=0, best=0;
  let left=60, time=0, cookStart=0, servedAt=0, perfect=false, speed=1;
  let day=1;
  try {
    const saved=Number(localStorage.getItem(dayKey));
    if(Number.isSafeInteger(saved) && saved>0)day=saved;
  } catch { /* Play without storage. */ }
  const district=()=>districts[(day-1)%districts.length];
  const quota=()=>Math.min(180,60+10*(day-1));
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
  function intro(){
    copy("Merienda sa Maynila", "Day "+day+" · "+district()+" · Earn ₱"+quota()+" in 60s"+(best?" · Best ₱"+best:""));
    cta.textContent="Start shift";
  }
  function ticket(){
    get("#receipt").textContent="DAY "+day+" · #"+String(count+1).padStart(2,"0");
    get("h2").textContent=foods[food];
    get("#sawsawan").textContent="With "+sauces[sauce].toLowerCase();
    get("#earnings").textContent="₱"+pesos+"/"+quota();
    get("#left").textContent=Math.ceil(left)+"s";
  }
  function next(){
    phase="choose"; cta.hidden=true; meter.hidden=true;
    food=count===0?day%3:(food+1+Math.floor(Math.random()*2))%3;
    sauce=count===0?(day+Math.floor(day/3))%3:Math.floor(Math.random()*3);
    zone=[.24,.5,.76][sauce]; speed=Math.min(1.65,1+.045*count+.03*(day-1));
    sticks.forEach(s=>s.visible=false);
    buttons.forEach(b=>b.classList.remove("picked"));
    ticket();copy("Ano’ng sa ’yo?","Tap the tray for the order on the ticket.");
  }
  function begin(){
    audio.startMusic(); audio.play("order");left=60;pesos=0;count=0;
    pause.hidden=false;get("aside").hidden=false;next();last=performance.now();
  }
  function pick(i:number){
    if(phase==="intro")begin();
    if(paused || phase!=="choose")return;
    if(i!==food){
      audio.play("click",.6);
      copy("Check the ticket","They asked for "+foods[food]+" with "+sauces[sauce].toLowerCase()+".");return;
    }
    audio.play("sizzle");phase="dip";cookStart=time;buttons[i].classList.add("picked");
    meter.hidden=false;cta.hidden=false;cta.textContent="Dip!";
    get("#zone").style.left=(zone-.135)*100+"%";get("#needle").style.left="0%";shownNeedle=0;
    get("#sauce p").textContent=sauces[sauce]+" · Dip in the green for +₱10";
    copy("Sawsawan","Tap Dip! or press Space");
    sticks[i].visible=true;
  }
  function dip(){
    if(paused || phase!=="dip" || time-cookStart<.25)return;
    perfect=Math.abs(shownNeedle-zone)<=.135;
    const amount=prices[food]+(perfect?10:0);
    pesos+=amount;count++;servedAt=time;phase="serve";cta.hidden=true;meter.hidden=true;
    get("#earnings").textContent="₱"+pesos+"/"+quota();
    if(pesos>best){
      best=pesos;try{localStorage.setItem(storeKey,String(best));}catch{/* No persistence */}
    }
    audio.play(perfect?"combo":"cash");copy(perfect?"Sakto! +₱"+amount:"Salamat! +₱"+amount,perfect?"Perfect dip":"Served");
  }
  function hold(){
    if(phase==="intro"||phase==="over")return;
    paused=!paused;pause.textContent=paused?"Resume":"Pause";
    if(paused)audio.stopMusic();else {last=performance.now();audio.startMusic();}
    stage.classList.toggle("paused",paused);
  }
  pause.onclick=hold;
  cta.onclick=()=>{if(phase==="intro"||phase==="over")begin();else dip();};
  get("#mute").onclick=()=>get("#mute").textContent=audio.toggleMuted()?"Muted":"Sound on";
  document.addEventListener("visibilitychange",()=>{if(document.hidden && !paused)hold();});
  window.addEventListener("keydown",e=>{
    if(e.repeat)return;
    if(e.key==="Escape")hold();
    if(e.code==="Space" && phase==="dip"){e.preventDefault();dip();}
    if(/^[123]$/.test(e.key))pick(Number(e.key)-1);
  });
  const ray=new T.Raycaster();
  canvas.onpointerdown=e=>{
    ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
    const hit=ray.intersectObjects(trays,true)[0];if(!hit)return;
    let o=hit.object;while(o.parent && o.parent!==scene)o=o.parent;
    const i=trays.indexOf(o as T.Group);if(i>=0)pick(i);
  };
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    camera.aspect=w/h;camera.fov=Math.max(37,2*Math.atan(.57/camera.aspect)*180/Math.PI);
    camera.position.set(0,2.86,5.32);camera.lookAt(0,1.31,0);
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
  function placeStick(u:number){
    const stick=sticks[food];
    const [x,z]=jars[sauce];
    const travel=T.MathUtils.smoothstep(u,0,.42);
    const handoff=T.MathUtils.smoothstep(u,.61,1);
    const dunk=T.MathUtils.smoothstep(u,.38,.53)-T.MathUtils.smoothstep(u,.53,.68);
    stick.position.set(T.MathUtils.lerp(lanes[food],x,travel)-handoff*.86,
      1.87+.28*Math.sin(travel*Math.PI)-.33*dunk-.45*handoff,
      T.MathUtils.lerp(.28,z,travel)+handoff*2.4);
    stick.rotation.set(.55-2.11*travel+2.38*handoff,-.2*(1-travel),.04);
  }
  function animate(now:number){
    const dt=Math.min(.15,Math.max(0,(now-last)*.001));last=now;
    if(!paused){
      time+=dt;
      if(phase!=="intro" && phase!=="over"){
        left=Math.max(0,left-dt);get("#left").textContent=Math.ceil(left)+"s";
        if(left<=0){
          phase="over";pause.hidden=true;meter.hidden=true;cta.hidden=false;
          const passed=pesos>=quota();
          if(passed){
            day++;
            try{localStorage.setItem(dayKey,String(day));}catch{ /* Session progress remains available. */ }
          }
          cta.textContent=passed?"Start day "+day:"Retry day "+day;
          audio.stopMusic();audio.play("ding");
          copy("Kita today · ₱"+pesos,count+" served · "+(passed?"Next stop: ":"Try again in ")+district()+" · Goal ₱"+quota());
          sticks.forEach(s=>s.visible=false);buttons.forEach(b=>b.classList.remove("picked"));
          get("aside").hidden=true;
        }
      }
      if(phase==="dip"){
        const t=(time-cookStart)*speed;
        shownNeedle=1-Math.abs(1-t%2);
        get("#needle").style.left=shownNeedle*99+"%";
        const stick=sticks[food];
        const lift=Math.min(1,(time-cookStart)*2.8);
        stick.position.set(lanes[food],1.4+.47*lift,.14+lift*.14);
        stick.rotation.set(.4+.25*lift,-.22,.05);
      }
      if(phase==="serve"){
        const u=Math.min(1,(time-servedAt)/1.35);
        placeStick(u);
        if(u===1){next();audio.play("order");}
      }
      const moving=phase==="dip"||phase==="serve";
      const reach=phase==="serve"?T.MathUtils.smoothstep(time-servedAt,0,.63):0;
      const destination=moving?T.MathUtils.lerp(lanes[food]+.28,2.32,reach):.28;
      const step=destination-vendor.root.position.x;
      vendor.root.position.x+=step*(1-Math.exp(-dt*7));
      vendor.animate(time,Math.min(1,Math.abs(step)),phase==="dip"?"cook":phase==="serve"&&perfect?"cheer":"idle");
      if(!reduced){
        steam.forEach((p,i)=>{
          const u=(time*.55+i*.217)%1;
          p.position.set(lanes[i%3]+Math.sin(i*12.3)*.45+.08*Math.sin(time*3+i),1.36+u*.7,.2);
          p.scale.set(.16+.19*u,.21+.49*u,1);p.material.opacity=.19*Math.sin(u*Math.PI);
        });
        jeep.position.x=((time*1.85+7)%28)-14;
        crowd.forEach((a,i)=>{
          a.root.position.x=(((time*(.75+.12*i)+i*3.4)%17)-8.5)*(i%2?-1:1);
          a.animate(time*.56+i,1,"idle");
        });
      }
    }
    if(!paused)renderer.render(scene,camera);
  }
  renderer.setAnimationLoop(animate);
}
