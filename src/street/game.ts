import * as T from "three";
import { createActor } from "./cast";
import { createCity } from "./city";
import { createStation, createDish } from "./kitchen";
import { createCounter } from "./counter";
import { createJeepney } from "./jeepney";
import { renderDishDataUrl } from "../graphics/animeFood";
import { AudioSystem } from "../systems/AudioSystem";
import "./style.css";

const names = ["Tapsilog", "Pork BBQ", "Halo-halo"];
const guests = ["estudyante","jeepney_driver","tita_lola","office_worker","balikbayan"];
const stops = ["Quiapo", "Binondo", "Ermita", "Sampaloc", "Intramuros"];
const bestKey = "manila-rush-jeepney-best";
const lanes = [-4.65, 0, 4.65];
type Mode = "ready" | "playing" | "paused" | "departing" | "over";
type Target = { cook: boolean; index: number };

export function startStreet() {
  const app = document.querySelector<HTMLElement>("#app")!;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2",{powerPreference:"high-performance"});
  if(!gl)throw new Error("WebGL 2 unavailable");
  const info=gl.getExtension("WEBGL_debug_renderer_info");
  const software=info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const renderer = new T.WebGLRenderer({canvas,context:gl});
  app.innerHTML = `<div id="street">
    <header><div class="brand">MANILA <span>RUSH</span></div>
      <div class="stat"><span id="route"></span><span class="cash"></span><span class="clock"></span></div>
      <nav><button id="view">View</button><button id="sound">Sound on</button><button id="pause" hidden>Pause</button><a href="?merienda">Merienda</a><a href="?classic">2D</a></nav>
    </header>
    <div class="meter" hidden><div></div></div>
    <footer><div><h1></h1><p aria-live="polite"></p></div><button class="go">Start run</button></footer>
  </div>`;
  const get = <E extends HTMLElement = HTMLElement>(selector:string) => app.querySelector<E>(selector)!;
  const stage = get("#street");
  stage.prepend(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color(0x21616a);
  const camera = new T.OrthographicCamera(-10,10,6,-6,0.1,100);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const audio = new AudioSystem();
  const sun = new T.DirectionalLight(0xffefcb, 2.05);
  sun.position.set(-6,12,6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:40});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias = .025;
  sun.shadow.bias = -.0004;
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.add(new T.HemisphereLight(0xfff6ed,0xffcebc,1.72),sun,sun.target);
  const city = createCity();
  scene.add(city);
  const jeep = createJeepney();
  jeep.position.set(0,-.18,-6.5);
  scene.add(jeep);
  const wheels = jeep.children.filter(c=>c.name.startsWith("wheel-"));
  const nena = createActor("nena");
  nena.root.scale.setScalar(1.16);
  scene.add(nena.root);
  const cast = guests.map(kind=>createActor(kind));
  for (const a of cast) scene.add(a.root);
  const plates = lanes.map((_,i)=>createDish(i));
  for(const p of plates){ p.visible=false; nena.root.add(p); p.position.set(0,1.075,.44); }
  const icons = (["tapsilog","pork_bbq","halo_halo"] as const).map(id=>renderDishDataUrl(id));
  const targets: T.Group[] = [];
  const tags: HTMLButtonElement[] = [];
  const anchors: T.Vector3[] = [];
  const passengers = lanes.map((x,i)=>{
    const counter = createCounter(i);
    const stove = createStation(i);
    counter.position.set(x,0,2.25);
    stove.position.set(x,0,-2.88);
    targets[i]=stove; targets[i+3]=counter;
    scene.add(counter,stove);
    anchors[i]=new T.Vector3(x-1.44,1.05,-2.18);
    anchors[i+3]=new T.Vector3(x+.87,1.64,3.72);
    return {x,actor:cast[i],order:i,done:false};
  });
  scene.traverse(o=>{
    if(o instanceof T.Mesh){
      o.receiveShadow = true;
      o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial;
    }
  });
  // Soft contact patches stay visible with software rendering and at low sun angles.
  const shade = document.createElement("canvas");
  shade.width=shade.height=64;
  const ctx=shade.getContext("2d")!;
  const radial=ctx.createRadialGradient(32,32,1,32,32,32);
  radial.addColorStop(0,"#231128a8");radial.addColorStop(1,"#23112800");
  ctx.fillStyle=radial;ctx.fillRect(0,0,64,64);
  const shadeMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
  function shadow(root:T.Group,w:number,d:number) {
    const patch=new T.Mesh(new T.PlaneGeometry(w,d),shadeMat);
    patch.rotation.x=-Math.PI/2;patch.position.y=.025;root.add(patch);
  }
  for (const actor of [nena,...cast])shadow(actor.root,1.6,1);
  targets.forEach((o,i)=>shadow(o,5,i<3?3:2));
  shadow(jeep,7,3.4);
  const meter=get(".meter"), go=get<HTMLButtonElement>(".go"), pause=get("#pause");
  let mode: Mode="ready", round=1, score=0, best=0, seconds=30, elapsed=0, departure=0;
  let carried=-1, preparation=0, target:Target|null=null, queued=-1;
  let angle=.19, desiredAngle=.19, hintUntil=0;
  try {best=Number(localStorage.getItem(bestKey))||0;} catch { /* Private browsing */ }
  const hint=(text:string,hold=0)=>{
    get("footer p").textContent=text;
    hintUntil=elapsed+hold;
  };
  function hud() {
    get("#route").textContent=stops[(round-1)%stops.length]+" · "+round;
    get(".cash").textContent="₱"+score;
    get(".clock").textContent=Math.ceil(seconds)+"s";
    get(".clock").classList.toggle("urgent",seconds<=7);
  }
  function mark() {
    passengers.forEach((p,i)=>{
      const tag=tags[i+3];
      tag.innerHTML=p.done ? "✓ Served" : `<img alt="" src="${icons[p.order]}">${names[p.order]}`;
      tag.classList.toggle("done",p.done);
      tag.classList.toggle("match",!p.done && (carried===p.order || queued===i));
      tags[i].classList.toggle("match",target?.cook===true && target.index===i);
    });
  }
  function resetRound() {
    target=null; carried=-1; queued=-1; preparation=0;
    meter.hidden=true;
    plates.forEach(p=>p.visible=false);
    nena.root.position.set(-2.15,0,.18);
    nena.root.rotation.y=.2;
    jeep.position.x=0;
    seconds=Math.max(14,30-(round-1)*2);
    const bag=[0,1,2];
    for (let i=2;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [bag[i],bag[j]]=[bag[j],bag[i]];
    }
    if(round===1) bag.splice(0,3,1,2,0);
    cast.forEach(a=>a.root.visible=false);
    passengers.forEach((p,i)=>{
      p.done=false; p.order=bag[i]; p.actor=cast[(round-1+i)%cast.length];
      const root=p.actor.root;
      root.visible=true;
      root.position.set(p.x-.65,0,3.55);
      root.rotation.y=.82;
    });
    tags.forEach(t=>t.hidden=false);
    mark(); hud();
  }
  function guide(){
    const count=passengers.filter(p=>p.done).length;
    get("h1").textContent= count+" / 3 served";
    hint(carried>=0 ? "Tap the matching passenger to serve "+names[carried]+"." :
      "Tap a kitchen station, then the passenger who ordered it.");
  }
  function togglePause() {
    if(mode==="playing"){
      mode="paused"; audio.stopMusic(); get("h1").textContent="Paused"; hint("The jeepney will wait.");
      pause.textContent="Resume"; go.hidden=false; go.textContent="Resume";
    }else if(mode==="paused"){
      mode="playing"; pause.textContent="Pause"; go.hidden=true; guide(); audio.startMusic();
    }
  }
  function start(){
    if(mode==="paused") return togglePause();
    if(mode!=="ready" && mode!=="over")return;
    round=1; score=0; resetRound(); mode="playing"; pause.hidden=false; go.hidden=true;
    guide(); audio.startMusic(); audio.play("order");
  }
  function choose(cook:boolean,index:number){
    if(mode!=="playing") return;
    const p=passengers[index];
    if(cook){
      if(carried>=0){hint("Deliver "+names[carried]+" first.",1.5);return;}
      if(preparation>0) return;
      if(!passengers.some(a=>!a.done && a.order===index)){
        hint("That order is already on board.",1.5);return;
      }
      queued=-1; target={cook,index};
      hint("Preparing "+names[index]+"… Tap a passenger to queue delivery.");
    }else{
      if(p.done) return;
      if(target?.cook && p.order===target.index){
        queued=index; hint("Delivery queued for counter "+(index+1)+".");
      }else if(carried===p.order) {
        target={cook,index}; hint("Serving "+names[carried]+"…");
      }else{
        hint(carried<0?"Cook "+names[p.order]+" at the back first.":"Find the highlighted "+names[carried]+" order.",1.8);
        return;
      }
    }
    audio.play("click"); mark();
  }
  for(let k=0;k<6;k++){
    const tag=document.createElement("button");
    tag.className="tag"+(k<3?" cook":"");
    if(k<3){
      tag.textContent=String(k+1);
      tag.setAttribute("aria-label","Cook "+names[k]);
    }
    tag.onclick=()=>choose(k<3,k%3);
    stage.insertBefore(tag,get("header")); tags.push(tag);
  }
  const ray=new T.Raycaster();
  renderer.domElement.onpointerdown=e=>{
    const rect=stage.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
    const objects=[...targets,...passengers.map(p=>p.actor.root)];
    const hit=ray.intersectObjects(objects,true)[0];
    if(!hit)return;
    let o=hit.object;
    while(o.parent && o.parent!==scene)o=o.parent;
    const k=objects.indexOf(o as T.Group);
    if(k>=0)choose(k<3,k%3);
  };
  go.onclick=start; pause.onclick=togglePause;
  get("#view").onclick=()=>{desiredAngle=desiredAngle>0?-.24:.24;};
  get("#sound").onclick=()=>{get("#sound").textContent=audio.toggleMuted()?"Muted":"Sound on";};
  document.addEventListener("visibilitychange",()=>{if(document.hidden && mode==="playing")togglePause();});
  window.addEventListener("keydown",e=>{
    if(e.repeat)return;
    if(e.key==="Escape")togglePause();
    const i="123qwe".indexOf(e.key.toLowerCase());
    if(i>=0)choose(i<3,i%3);
  });
  resetRound();
  get("h1").textContent="Jeepney Rush 3D";
  hint("Serve three passengers before departure."+(best?" Best ₱"+best:""));
  function finish(){
    mode="over"; target=null; meter.hidden=true; audio.stopMusic(); audio.play("walkout");
    pause.hidden=true; go.hidden=false; go.textContent="Try again";
    get("h1").textContent="Last trip · ₱"+score;
    hint("Reached stop "+round+" · Best ₱"+best);
  }
  function earn(amount:number) {
    score+=amount;
    if(score>best){
      best=score;
      try {localStorage.setItem(bestKey,String(best));} catch { /* Scores stay in memory. */ }
    }
  }
  const position=(element:HTMLElement,anchor:T.Vector3)=>{
    const v=anchor.clone().project(camera);
    element.style.left=(v.x+1)*50+"%";
    element.style.top=(1-v.y)*50+"%";
  };
  function deliver(index:number){
    passengers[index].done=true;
    plates[carried].visible=false;
    carried=-1; queued=-1; target=null;
    const amount=100+Math.floor(seconds);
    earn(amount); audio.play("cash");
    const tip=document.createElement("div");
    tip.className="float"; tip.textContent="+₱"+amount;
    position(tip,new T.Vector3(lanes[index],1.3,2.2));
    stage.append(tip); tip.onanimationend=()=>tip.remove();
    mark(); guide();
    if(passengers.every(p=>p.done)){
      mode="departing"; tags.forEach(t=>t.hidden=true); departure=0; pause.hidden=true;
      get("h1").textContent="Sakay na!";
      hint("Everyone served! Next stop: "+stops[round%stops.length]);
      audio.play("fever");
    }
  }
  function update(dt:number) {
    elapsed+=dt;
    let speed=0;
    if(mode==="playing"){
      seconds=Math.max(0,seconds-dt);
      if(!seconds){finish();}
      else if(target){
        const {cook,index}=target;
        const pos=nena.root.position;
        const dx=lanes[index]-pos.x, dz=(cook?-1.35:1.22)-pos.z;
        const d=Math.hypot(dx,dz);
        if(d>.035){
          const step=Math.min(1,dt*7.5/d);
          pos.x+=dx*step;pos.z+=dz*step;
          nena.root.rotation.y=Math.atan2(dx,dz);
          speed=1;
        }else if(cook){
          nena.root.rotation.y=Math.PI-.3;
          if(!preparation)audio.play(index===2?"ding":"sizzle");
          preparation+=dt;
          meter.hidden=false;
          get(".meter div").style.transform="scaleX("+Math.min(preparation/.95,1)+")";
          if(preparation>=.95){
            meter.hidden=true; preparation=0;
            carried=index; plates[index].visible=true;
            audio.play("ding");
            nena.root.rotation.y=.12;
            target=queued>=0 ? {cook:false,index:queued} : null;
            guide(); mark();
          }
        }else deliver(index);
      }else if(hintUntil && elapsed>hintUntil)guide();
      hud();
    }else if(mode==="departing"){
      departure+=dt;
      const x=departure<1.4 ? 8*departure**2 : -16*(1-(departure-1.4)/1.4)**2;
      wheels.forEach(w=>w.rotation.z-=(x-jeep.position.x)/.4);
      jeep.position.x=x;
      if(departure>=2.8){
        round++; resetRound(); mode="playing"; pause.hidden=false; guide(); audio.play("order");
      }
    }
    nena.animate(elapsed,speed,mode==="departing"?"cheer":preparation?"cook":carried>=0?"carry":"idle");
    passengers.forEach((p,i)=>{
      const walking=mode==="departing" && departure>.24+i*.12;
      const actor=p.actor.root;
      if(walking){
        actor.rotation.y=Math.PI/2;
        actor.position.x+=dt*6.4;
      }
      p.actor.animate(elapsed+i*.76,walking?1:0,p.done && !walking?"cheer":"idle");
    });
  }
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h;
    renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio,(software?860:1800)/w));
    renderer.setSize(w,h,false);
    const width=Math.max(aspect<1?17.5:20.5,aspect*11.7);
    camera.left=-width/2; camera.right=width/2;
    camera.top=width/aspect/2;camera.bottom=-camera.top;camera.updateProjectionMatrix();
  }
  function frameCamera(){
    const pitch=stage.clientWidth<stage.clientHeight ? .82 : .61;
    const focus=-1.35;
    camera.position.set(24*Math.sin(angle)*Math.cos(pitch),24*Math.sin(pitch),focus+24*Math.cos(angle)*Math.cos(pitch));
    camera.lookAt(0,0,focus); camera.updateMatrixWorld();
    tags.forEach((tag,i)=>position(tag,anchors[i]));
    position(meter,new T.Vector3(nena.root.position.x,2.5,-1.35));
  }
  window.addEventListener("resize",resize);
  resize();
  let last=performance.now(), lastDraw=0;
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
    if(mode!=="paused" && mode!=="over")update(dt);
    angle+=(desiredAngle-angle)*(reduced?1:1-Math.exp(-dt*6));
    frameCamera();
    if (mode==="paused" || mode==="over") {
      if (Math.abs(desiredAngle-angle)<.0001 && now-lastDraw<500) return;
    }
    renderer.render(scene,camera);
    lastDraw=now;
  });
}
