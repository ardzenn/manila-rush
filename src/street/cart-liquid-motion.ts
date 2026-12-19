import * as T from "three";

type Hit = "oil"|"sauce"|"refill";
const bounds={oil:.47,sauce:.174,refill:.16};
const durations={oil:.68,sauce:.57,refill:.75};

export function createCartLiquids(scene:T.Scene,reduced:boolean){
  const ringGeometry=new T.RingGeometry(.90,1,32).rotateX(-Math.PI/2);
  const dropGeometry=new T.SphereGeometry(.018,7,5);
  const makeMaterial=()=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0});
  const pool=Array.from({length:3},()=>{
    const root=new T.Group();root.visible=false;scene.add(root);
    const rings=Array.from({length:2},()=>new T.Mesh(ringGeometry,makeMaterial()));
    const drops=Array.from({length:7},()=>new T.Mesh(dropGeometry,makeMaterial()));
    root.add(...rings,...drops);
    return {root,rings,drops,started:-Infinity,kind:"oil" as Hit,span:0};
  });
  let cursor=0;
  return {
    hit(kind:Hit,point:T.Vector3,time:number,color:number,span=bounds[kind]){
      if(reduced)return;
      const p=pool[cursor++%pool.length];
      p.kind=kind;p.started=time;p.span=span;p.root.position.copy(point);
      for(const m of [...p.rings,...p.drops])m.material.color.setHex(color);
    },
    update(time:number){
      for(const p of pool){
        const duration=durations[p.kind];
        const t=(time-p.started)/duration;
        p.root.visible=t>=0&&t<1;
        if(!p.root.visible)continue;
        p.rings.forEach((m,i)=>{
          const u=(t-i*.18)/(1-i*.18);
          m.visible=u>=0&&u<1;
          const r=p.span*(.18+.82*Math.max(0,u));
          m.position.y=.009+i*.003;m.scale.set(r,1,r*(p.kind==="oil"?.78:1));
          m.material.opacity=.62*Math.sin(Math.PI*T.MathUtils.clamp(u,0,1))*(1-u*.6);
        });
        p.drops.forEach((m,i)=>{
          const d=t*(p.kind==="refill"?1.13:1.62)+i*.016;
          m.visible=d<1;
          const theta=i*2.39996, radius=p.span*(.18+.47*d);
          const height=p.kind==="oil"?.17:p.kind==="refill"?.13:.093;
          m.position.set(Math.cos(theta)*radius,.015+height*4*d*(1-d),Math.sin(theta)*radius*.78);
          m.scale.setScalar((i%3===0?1.18:.78)*Math.max(.26,1-d*.51));
          m.material.opacity=Math.max(0,.86*(1-d));
        });
      }
    }
  };
}
