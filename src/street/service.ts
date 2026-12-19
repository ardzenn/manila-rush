import * as T from "three";
import {createActor} from "./cast";

export const regulars = [
  ["estudyante","Mika"],["jeepney_driver","Jun"],["tita_lola","Lita"],
  ["office_worker","Paolo"],["balikbayan","Nico"],
] as const;

export function createLine(scene:T.Scene){
  // The next customer advances only after the front guest is served or leaves.
  const line=regulars.map(([kind,name],i)=>{
    const actor=createActor(kind);
    scene.add(actor.root);
    actor.root.scale.setScalar(1.24-i*.018);
    return {...actor,name,exit:false};
  });
  const slots=[[0,-1.15],[1.06,-1.69],[2.12,-2.13],[3.24,-2.52],[4.47,-2.96]];
  function reset(){
    line.forEach((a,i)=>{
      a.exit=false;
      a.root.position.set(slots[i][0],0,slots[i][1]);
      a.root.rotation.y=i?-.55:0;
    });
  }
  reset();
  return {
    line,reset,
    advance(){
      const guest=line.shift()!;
      guest.exit=true;line.push(guest);
    },
    update(dt:number,time:number,served:boolean,reduced:boolean){
      line.forEach((a,i)=>{
        const p=a.root.position;
        if(a.exit && (p.x< -4.8 || reduced)){
          p.set(6,0,-3.2);a.exit=false;
        }
        const [x,z]=a.exit?[-5.4,-1.2]:slots[i];
        const d=Math.hypot(x-p.x,z-p.z);
        const walking=d>.02;
        const fraction=walking?Math.min(1,(reduced?20:dt*(a.exit?3.6:2.8))/d):0;
        p.x+=(x-p.x)*fraction;p.z+=(z-p.z)*fraction;
        const turn=walking?-1.24:i?-.54:0;
        a.root.rotation.y+=(turn-a.root.rotation.y)*Math.min(dt*10,1);
        a.animate(time+i*.92,walking?1:0,i===0&&served?"carry":"idle");
      });
    }
  };
}

function mesh(parent:T.Object3D,shape:T.BufferGeometry,color:number,x:number,y:number,z:number){
  const m=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.59}));
  m.position.set(x,y,z);parent.add(m);return m;
}
export function createBench(scene:T.Scene){
  const bench=new T.Group();scene.add(bench);
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>
    mesh(bench,new T.BoxGeometry(w,h,d),c,x,y,z);
  const metal=0x93a2a7;
  box(0,.89,1.46,6.38,.18,1.69,0x275357);
  box(0,.986,1.46,6.38,.03,1.69,metal);
  box(0,1,2.28,6.39,.06,.04,0x254044);
  // Cash box and divider, facing the player.
  const cash=new T.Group();scene.add(cash);
  cash.position.set(-1.68,1.01,1.33);
  mesh(cash,new T.BoxGeometry(1.14,.16,.68),0x143537,0,.08,0);
  mesh(cash,new T.BoxGeometry(1.05,.035,.61),0x12252a,0,.17,0);
  for(let i=0;i<3;i++){
    mesh(cash,new T.BoxGeometry(.28,.05,.49),[0x9dd179,0xffcd64,0xa88bd3][i],(i-1)*.34,.208,0);
    mesh(cash,new T.BoxGeometry(.28,.014,.12),0xfff0db,(i-1)*.34,.24,0);
  }
  const lid=mesh(cash,new T.BoxGeometry(1.14,.08,.68),0x027570,0,.26,-.36);
  const burner=box(0,1.07,1.42,1.54,.14,1.09,0x203644);
  const pan=mesh(bench,new T.CylinderGeometry(.61,.45,.23,32),0x303441,0,1.23,1.39);
  pan.scale.z=.78;
  const oil=mesh(bench,new T.CylinderGeometry(.57,.56,.015,32),0xd47812,0,1.345,1.39);
  oil.scale.z=.78;
  const ring=mesh(bench,new T.TorusGeometry(.61,.023,6,40),metal,0,1.35,1.39);
  ring.rotation.x=Math.PI/2;ring.scale.y=.78;
  box(.94,1.27,1.39,.77,.08,.13,0x38272b);
  const grate=new T.Group();
  scene.add(grate);
  for(let i=-4;i<=4;i++){
    const x=i*.117;
    mesh(grate,new T.BoxGeometry(.032,.045,.9*Math.sqrt(1-x*x/.36)),metal,x,1.39,1.39);
  }
  const bubbles=Array.from({length:18},(_,i)=>mesh(bench,new T.SphereGeometry(.027,6,4),0xffde87,
    Math.cos(i*2.4)*.12*Math.sqrt(i),1.35,1.39+Math.sin(i*2.4)*.095*Math.sqrt(i)));
  const plate=mesh(bench,new T.CylinderGeometry(.5,.41,.048,32),0xffedc9,1.63,1.05,1.43);
  plate.scale.z=.75;
  const edge=mesh(bench,new T.TorusGeometry(.46,.018,6,32),0x017b81,1.63,1.08,1.43);
  edge.rotation.x=Math.PI/2;edge.scale.y=.75;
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
  const rain=new T.BufferGeometry(), drops=new Float32Array(240*6);
  rain.setAttribute("position",new T.BufferAttribute(drops,3));
  const shower=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xe4fbff,transparent:true,opacity:.66}));
  shower.frustumCulled=false;scene.add(shower);
  return {cash,tongs,thief,grate,plate,update(dt:number,time:number,cooking:boolean,event:string,locked:boolean){
    lid.visible=locked;
    lid.position.z=0;lid.position.y=.3;
    const warning=event==="heat";
    burner.material.color.setHex(warning?0xff4126:0x203644);
    oil.material.color.setHex(warning?0xe33306:grate.visible?0xb64d18:0xd47812);
    bubbles.forEach((b,i)=>{
      b.visible=cooking&&!grate.visible||warning;
      b.scale.setScalar((warning?2:1)*(.95+Math.sin(time*10+i)*.66));
    });
    const approaching=event==="thief";
    const pos=thief.root.position;
    pos.x=T.MathUtils.clamp(pos.x+(approaching?2.9:-5)*dt,-6,-1.65);
    thief.root.visible=pos.x> -5.8;
    thief.root.rotation.y=approaching?(pos.x< -1.7?1.3:0):-1.4;
    thief.animate(time,pos.x< -1.7?1:0,pos.x>=-1.7?"cook":"idle");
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
