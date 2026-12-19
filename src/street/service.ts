import * as T from "three";
import {createVendorWorktop} from "./cart";
import {createKawaliGeometry} from "./kawali-mesh";
import {createActor,featuredRegulars} from "./cast";

export const regulars = [
  ["estudyante","Mika"],["jeepney_driver","Jun"],["tita_lola","Lita"],
  ["office_worker","Paolo"],["balikbayan","Nico"],
] as const;

export const MAIN_COUNTER={x:0,z:-1.15};
export const PUBLIC_COUNTER={x:1.06,z:-1.69};
const WAITING=[MAIN_COUNTER,{x:-1.48,z:-2.34},{x:-2.88,z:-2.64}];
const STREET_EDGE=9.2;
type Mark={x:number;z:number};
type Guest=ReturnType<typeof createActor> & { name:string;exit:boolean };
type Trip={via:Mark[];speed:number;kind:"out-main"|"in-main"|"out-side"|"in-side"};

export function createLine(scene:T.Scene){
  const actors:Guest[]=[...regulars,...featuredRegulars].map(([kind,name],i)=>{
    const actor=createActor(kind,kind==="estudyante"&&name==="Mika"?"mika-masculine":undefined);
    actor.root.name="Customer "+name;
    scene.add(actor.root);
    actor.root.scale.setScalar(1.24-Math.min(i,4)*.018);
    return {...actor,name,exit:false};
  });
  // The cooked-food booth and the public snack shelf own different guests.
  // Serving one booth cannot promote, displace, or charge a guest at the other.
  const originalMain=[actors[0],actors[2],actors[3]], sideVisitors=[actors[1],actors[4]];
  const featured=actors.slice(regulars.length),standby=featured.slice();
  const line=originalMain.slice(), trips=new Map<Guest,Trip>();
  let sideVisit=0, departingFront:Guest|undefined;
  const publicGuest=()=>sideVisitors[sideVisit];
  const sitsAt=(a:Guest,spot:Mark,r=.13)=>a.root.visible&&!a.exit&&
    Math.hypot(a.root.position.x-spot.x,a.root.position.z-spot.z)<r;
  const to=(guest:Guest,spot:Mark,yaw:number)=>{
    guest.root.position.set(spot.x,0,spot.z);
    guest.root.rotation.y=yaw;
  };
  const idleYaw=(slot:number)=>slot===0?0:slot===1?.13:.24;
  function reset(){
    line.splice(0,line.length,...originalMain);
    sideVisit=0;departingFront=undefined;trips.clear();standby.splice(0,standby.length,...featured);
    for(const a of actors){a.root.visible=true;a.exit=false;}
    line.forEach((a,i)=>to(a,WAITING[i],idleYaw(i)));
    to(publicGuest(),PUBLIC_COUNTER,.08);
    to(sideVisitors[1],{x:STREET_EDGE,z:-3.79},-Math.PI/2);
    sideVisitors[1].root.visible=false;
    for(const a of standby){to(a,{x:-STREET_EDGE,z:-3.03},Math.PI/2);a.root.visible=false;}
  }
  function step(a:Guest,spot:Mark,budget:number){
    const p=a.root.position, dx=spot.x-p.x, dz=spot.z-p.z;
    const d=Math.hypot(dx,dz), travel=Math.min(d,budget);
    if(d>0 && travel>0){
      p.x+=dx*travel/d;p.z+=dz*travel/d;
      return {left:budget-travel,yaw:Math.atan2(dx,dz),distance:travel};
    }
    return {left:budget,yaw:0,distance:0};
  }
  function move(a:Guest,dt:number,walkingYaw:number|undefined,standYaw:number,reduced:boolean){
    const goal=walkingYaw??standYaw, angle=goal-a.root.rotation.y;
    if(reduced){a.root.rotation.y=goal;return;}
    a.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-13*dt));
  }
  function startTrip(a:Guest,kind:Trip["kind"],speed:number,via:Mark[]){
    trips.set(a,{kind,speed,via});
  }
  function enterRear(a:Guest){
    to(a,{x:-STREET_EDGE,z:-3.03},Math.PI/2);a.root.visible=true;a.exit=false;
    startTrip(a,"in-main",4.25,[{x:-3.65,z:-3.03}]);
  }
  function stepTrip(a:Guest,trip:Trip,dt:number,reduced:boolean){
    // Reduced-motion mode still owns the same appointments, but skips the walk.
    let left=reduced?100:dt*trip.speed, heading:number|undefined,moved=0;
    while(trip.via.length && left>0){
      const {left:remain,yaw,distance}=step(a,trip.via[0],left);
      if(distance>0){heading=yaw;moved+=distance;}
      if(sitsOnMark(a,trip.via[0]))trip.via.shift();else break;
      left=remain;
    }
    const done=trip.via.length===0;
    if(!done)return {moved,heading};
    trips.delete(a);
    if(trip.kind==="out-main"){
      // Only someone still owning the rear slot resumes the entry walk now.
      // An exiting guest is eligible for the pool only after leaving the scene.
      if(line.includes(a))enterRear(a);
      else{a.exit=false;a.root.visible=false;standby.push(a);}
    }else if(trip.kind==="out-side"){
      a.root.visible=false;to(a,{x:STREET_EDGE,z:-3.79},-Math.PI/2);
    }
    return {moved,heading};
  }
  const sitsOnMark=(a:Guest,m:Mark)=>Math.hypot(a.root.position.x-m.x,a.root.position.z-m.z)<1e-5;
  function advance(){
    const guest=line.shift()!;
    const rear=standby.shift()??guest;
    // Never replace an ordering or paying guest. New faces only enter the
    // vacancy at the back, then work through the usual exact front order.
    line.push(rear);guest.exit=true;departingFront=guest;
    if(rear!==guest)enterRear(rear);
    startTrip(guest,"out-main",4.35,[{x:0,z:-4.02},{x:-STREET_EDGE,z:-4.02}]);
  }
  function advanceSide(){
    const previous=publicGuest();
    previous.exit=true;
    const {x,z}=previous.root.position;
    startTrip(previous,"out-side",4.65,[{x,z:Math.min(z,-2.75)},{x:STREET_EDGE,z:-2.75}]);
    sideVisit=(sideVisit+1)%sideVisitors.length;
    const next=publicGuest();
    next.exit=false;next.root.visible=true;
    to(next,{x:STREET_EDGE,z:-3.79},-Math.PI/2);
    startTrip(next,"in-side",4.15,[{x:1.73,z:-3.79},{x:1.73,z:-2.66},PUBLIC_COUNTER]);
  }
  reset();
  return {
    actors,line,reset,advance,advanceSide,publicGuest,
    frontArrived:()=>sitsAt(line[0],MAIN_COUNTER),
    nextArrived:()=>sitsAt(line[1],WAITING[1]),
    sideArrived:()=>sitsAt(publicGuest(),PUBLIC_COUNTER),
    update(dt:number,time:number,served:boolean,reduced:boolean,selfServing?:Guest){
      for(const [i,a] of actors.entries()){
        if(!a.root.visible||a===selfServing&&!a.exit)continue;
        const slot=line.indexOf(a);
        const trip=trips.get(a);
        let moved=0,heading:number|undefined;
        if(trip){
          ({moved,heading}=stepTrip(a,trip,dt,reduced));
        }else if(slot>=0){
          const frontBlocked=slot===0&&departingFront?.exit&&departingFront.root.position.z>-2.28;
          // Only the main counter is exclusive. Each waiting spot is a static
          // waypoint; bodies never aim at or tug along behind another actor.
          const waitingBlocked=slot>0&&Math.hypot(WAITING[slot].x-line[slot-1].root.position.x,
            WAITING[slot].z-line[slot-1].root.position.z)<.78;
          if(!frontBlocked&&!waitingBlocked){
            const r=step(a,WAITING[slot],reduced?100:dt*2.9);
            moved=r.distance;if(moved>.002)heading=r.yaw;
          }
        }
        move(a,dt,heading,slot<0?.08:idleYaw(slot),reduced);
        a.animate(time+i*.92,!reduced&&moved>.008?.84:0,slot===0&&served?"carry":"idle");
      }
    }
  };
}

function mesh(parent:T.Object3D,shape:T.BufferGeometry,color:number,x:number,y:number,z:number){
  const m=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.59}));
  m.position.set(x,y,z);parent.add(m);return m;
}
export function createBench(scene:T.Scene,counterWidthScale=1){
  const bench=new T.Group();scene.add(bench);
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>
    mesh(bench,new T.BoxGeometry(w,h,d),c,x,y,z);

  box(0,.89,1.46,6.38*counterWidthScale,.18,1.69,0x275357);
  const metal=0x93a2a7;
  const worktop=createVendorWorktop(6.38*counterWidthScale);
  worktop.position.set(0,.986,1.46);
  worktop.receiveShadow=true;
  bench.add(worktop);
  box(0,1,2.28,6.39*counterWidthScale,.06,.04,0x254044);
  // Clear coin jar. Preserve the existing cash target and locking state.
  const cash=new T.Group();scene.add(cash);
  cash.name="Counter coin jar";
  cash.position.set(-1.68,1.01,1.33);
  const jarBase=0x233d59, jarRadius=.23, jarHeight=.30;
  const glass=new T.Mesh(
    new T.CylinderGeometry(jarRadius+.015,jarRadius,jarHeight,28,1,true),
    new T.MeshStandardMaterial({color:0xc4edf2,transparent:true,opacity:.24,
      roughness:.16,depthWrite:false,side:T.FrontSide}));
  glass.position.y=.151;glass.renderOrder=2;cash.add(glass);
  mesh(cash,new T.CylinderGeometry(.233,.244,.029,28),jarBase,0,.015,0);
  const rim=mesh(cash,new T.TorusGeometry(.238,.014,6,28),jarBase,0,.298,0);
  rim.rotation.x=Math.PI/2;
  for(let i=0;i<17;i++){
    const a=i*2.399963,r=.065+.087*Math.sqrt((i%7)/6),radius=[.045,.054,.061][i%3];
    const coin=mesh(cash,new T.CylinderGeometry(radius,radius,.011,13),
      [0xbc9452,0xc0c9cf,0x8996a1][i%3],r*Math.cos(a),.043+.037*Math.floor(i/5),r*Math.sin(a));
    coin.rotation.x=.12*Math.sin(2*a);coin.rotation.z=.24*Math.cos(a);
  }
  const lid=new T.Group();
  lid.name="Coin jar locking lid";lid.position.y=.30;lid.visible=false;cash.add(lid);
  mesh(lid,new T.CylinderGeometry(.257,.257,.034,28),jarBase,0,.018,0);
  mesh(lid,new T.BoxGeometry(.17,.023,.036),0x86a2b8,0,.045,0);
  const burner=box(0,1.07,1.42,1.54,.14,1.09,0x203644);
  const pan=new T.Mesh(createKawaliGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.24}));
  pan.position.set(0,1.23,1.39);pan.receiveShadow=true;bench.add(pan);
  pan.scale.z=.78;
  const oil=mesh(bench,new T.CylinderGeometry(.57,.56,.015,48),0x9b682f,0,1.345,1.39);
  // Soft reflected light on the oil, leaving the heat-warning tint intact.
  const oilCanvas=document.createElement("canvas");
  oilCanvas.width=oilCanvas.height=128;
  const oilBrush=oilCanvas.getContext("2d")!;
  const oilFalloff=oilBrush.createRadialGradient(54,41,4,64,64,70);
  oilFalloff.addColorStop(0,"#fafafa");
  oilFalloff.addColorStop(.66,"#dddddd");
  oilFalloff.addColorStop(1,"#929292");
  oilBrush.fillStyle=oilFalloff;
  oilBrush.fillRect(0,0,128,128);
  oilBrush.save();
  oilBrush.translate(74,45);
  oilBrush.rotate(-.28);
  oilBrush.scale(1,.27);
  const reflection=oilBrush.createRadialGradient(0,0,0,0,0,42);
  reflection.addColorStop(0,"#ffffff88");
  reflection.addColorStop(1,"#ffffff00");
  oilBrush.fillStyle=reflection;
  oilBrush.fillRect(-42,-42,84,84);
  oilBrush.restore();
  oil.material.map=new T.CanvasTexture(oilCanvas);
  oil.material.map.colorSpace=T.SRGBColorSpace;
  oil.material.roughness=.31;
  oil.material.needsUpdate=true;
  oil.scale.z=.78;
  const ring=mesh(bench,new T.TorusGeometry(.603,.012,8,40),0x8e8980,0,1.35,1.39);
  ring.rotation.x=Math.PI/2;ring.scale.y=.78;
  box(.727,1.272,1.39,.31,.057,.095,0x545151);
  const handle=mesh(bench,new T.CylinderGeometry(.057,.068,.62,14).rotateZ(Math.PI/2),0x483c34,1.018,1.27,1.39);
  handle.material.roughness=.82;
  box(1.242,1.274,1.39,.075,.083,.105,0x50423b);
  const grate=new T.Group();
  scene.add(grate);
  for(let i=-4;i<=4;i++){
    const x=i*.117;
    mesh(grate,new T.BoxGeometry(.032,.045,.9*Math.sqrt(1-x*x/.36)),metal,x,1.39,1.39);
  }
  const bubbles=Array.from({length:18},(_,i)=>mesh(bench,new T.SphereGeometry(.027,6,4),0xffde87,
    Math.cos(i*2.4)*.12*Math.sqrt(i),1.35,1.39+Math.sin(i*2.4)*.095*Math.sqrt(i)));
  const rippleGeo=new T.TorusGeometry(.042,.004,5,18).rotateX(Math.PI/2);
  const rippleMat=new T.MeshBasicMaterial({color:0xffd993,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide});
  bubbles.slice(0,8).forEach(b=>{const ripple=new T.Mesh(rippleGeo,rippleMat);ripple.position.y=.004;b.add(ripple);});
    const tongs=new T.Group();scene.add(tongs);
  for(const side of [-1,1]){
    const arm=mesh(tongs,new T.BoxGeometry(.042,.038,1.21),0xb4c6ca,side*.091,0,.6);
    arm.rotation.y=-side*.054;
    mesh(tongs,new T.BoxGeometry(.056,.064,.59),0x8c251e,side*.06,0,.92);
    mesh(tongs,new T.BoxGeometry(.05,.11,.15),metal,side*.117,0,0);
  }
  tongs.rotation.order="YXZ";tongs.rotation.x=-.28;tongs.rotation.y=.58;
  const thief=createActor("thief");thief.root.scale.setScalar(1.24);scene.add(thief.root);
  thief.root.position.set(-6,0,-1.14);
  let thiefIncident="";
  let thiefReachStart:number|null=null;
  const thiefRailZ=-1.14;
  const rain=new T.BufferGeometry(), drops=new Float32Array(240*6);
  rain.setAttribute("position",new T.BufferAttribute(drops,3));
  const shower=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xe4fbff,transparent:true,opacity:.66}));
  shower.frustumCulled=false;scene.add(shower);
  return {cash,tongs,thief,grate,update(dt:number,time:number,cooking:boolean,event:string,locked:boolean){
    lid.visible=locked;
    lid.position.z=0;lid.position.y=.3;
    const warning=event==="heat";
    burner.material.color.setHex(warning?0xff4126:0x203644);
    oil.material.color.setHex(warning?0xe33306:grate.visible?0x9c5024:0x9b682f);
    bubbles.forEach((b,i)=>{
      b.visible=cooking&&!grate.visible||warning;
      b.scale.setScalar((warning?2:1)*(.95+Math.sin(time*10+i)*.66));
    });
    const kind=event==="thief"||event==="snatch"?event:"";
    if(kind!==thiefIncident){thiefIncident=kind;thiefReachStart=null;}
    const pos=thief.root.position;
    const counterX=kind==="snatch"?-1.71:-1.68;
    const remaining=Math.max(0,counterX-pos.x);
    const walkingRate=T.MathUtils.lerp(1.45,2.9,Math.min(1,remaining/.55));
    pos.x=kind?Math.min(counterX,pos.x+walkingRate*dt):Math.max(-6,pos.x-5*dt);
    pos.z=thiefRailZ;thief.root.visible=pos.x>-5.8;
    const atCounter=!!kind&&Math.abs(counterX-pos.x)<.012;
    if(atCounter&&thiefReachStart===null)thiefReachStart=time;
    const age=atCounter?Math.max(0,time-(thiefReachStart??time)):0;
    const reaching=atCounter&&age>=.12&&!(kind==="thief"&&locked);
    const targetYaw=!kind?-1.4:!atCounter?1.3:reaching?(kind==="snatch"?.12:-.12):.25*Math.cos(age*8);
    const turn=Math.atan2(Math.sin(targetYaw-thief.root.rotation.y),Math.cos(targetYaw-thief.root.rotation.y));
    thief.root.rotation.y+=turn*(1-Math.exp(-11*dt));
    thief.animate(time,atCounter?0:kind?walkingRate/2.9:1,reaching?"cook":"idle");
    shower.visible=event==="rain";
    if(shower.visible){
      for(let i=0;i<240;i++){
        const j=i*6;
        drops[j]=(i*3.671%12)-6;drops[j+1]=5-(time*6+i*.571)%5;drops[j+2]=-1-i%7;
        drops[j+3]=drops[j]-.05;drops[j+4]=drops[j+1]-.33;drops[j+5]=drops[j+2];
      }
      rain.attributes.position.needsUpdate=true;
    }
  }};
}
