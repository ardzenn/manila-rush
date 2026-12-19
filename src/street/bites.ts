import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const steel = 0xc5d2da;
const gloss = new T.MeshStandardMaterial({ vertexColors:true, roughness:.33, metalness:.12 });
// Wet food reflects softly; the shared enamel gloss otherwise whites out dark sauce.
const sauceFill = new T.MeshStandardMaterial({ vertexColors:true, roughness:.64, metalness:0 });
const crisp = new T.MeshStandardMaterial({ vertexColors:true, roughness:.58 });
const cache = new Map<string, T.Group>();

// Batch each prop once. Skewers and fries can then be picked up repeatedly
// without allocating a new geometry per order.
class Parts {
  private parts:T.BufferGeometry[] = [];

  add(shape:T.BufferGeometry, color:number, x:number,y:number,z:number, toast=false) {
    const g=shape.index ? shape.toNonIndexed() : shape;
    if(g!==shape) shape.dispose();
    const p=g.attributes.position;
    const colors=new Float32Array(3*p.count);
    const base=new T.Color(color);
    for(let i=0;i<p.count;i++) {
      const v=base.clone();
      if(toast) {
        const end=Math.abs(p.getX(i));
        v.lerp(new T.Color(0xb85107),Math.min(.56,Math.max(0,end-.12)*6));
        if(p.getY(i)<0) v.multiplyScalar(.74);
      }
      v.toArray(colors,i*3);
    }
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    g.deleteAttribute("uv");
    this.parts.push(g.translate(x,y,z));
  }

  rod(a:number[], b:number[], r:number, color=steel) {
    const start=new T.Vector3().fromArray(a), end=new T.Vector3().fromArray(b);
    const dir=end.clone().sub(start);
    const geo=new T.CylinderGeometry(r,r,dir.length(),7);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    const center=start.lerp(end,.5);
    this.add(geo,color,center.x,center.y,center.z);
  }

  bake(group:T.Group, material=gloss) {
    const mesh=new T.Mesh(mergeGeometries(this.parts),material);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    this.parts.forEach(g=>g.dispose());
    this.parts=[];
  }
}

function build(key:string, fn:(p:Parts,group:T.Group)=>void) {
  const old=cache.get(key);
  if(old) return old.clone();
  const group=new T.Group(), p=new Parts();
  group.name=key;
  fn(p,group);
  cache.set(key,group);
  return group.clone();
}

function fries(p:Parts, group:T.Group, piled:boolean) {
  const palette=[0xffc12d,0xffdf6c,0xffa817,0xffca3c,0xf89a10];
  let seed=972;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const layers=piled?7:3;
  for(let layer=0;layer<layers;layer++){
    const rows=piled?11-layer:5-layer;
    const columns=piled?3:1;
    for(let i=0;i<rows;i++) {
      for(let j=0;j<columns;j++){
        const len=.288+rand()*.13;
        const thick=.044+rand()*.018;
        const fry=new RoundedBoxGeometry(len,thick,thick,1,.009);
        const angle=(rand()-.5)*(piled?1.95:1.1);
        const x=(j-(columns-1)/2)*(.412-.017*layer)+(rand()-.5)*.075;
        const y=(piled?.067:-.042)+layer*.047+rand()*.012;
        const z=(i-(rows-1)/2)*.059+(rand()-.5)*.032;
        fry.rotateY(angle).rotateZ((rand()-.5)*.28).rotateX((rand()-.5)*.32);
        p.add(fry,palette[Math.floor(rand()*palette.length)],x,y,z,true);
      }
    }
  }
  p.bake(group,crisp);
}

export function friesTray():T.Group {
  return build("Fries tray",(p,group)=>{
    p.add(new RoundedBoxGeometry(1.426,.115,.926,2,.048),0x98a6b3,0,.0575,0);
    p.add(new RoundedBoxGeometry(1.45,.034,.95,2,.016),0xe0e7ef,0,.117,0);
    p.add(new RoundedBoxGeometry(1.39,.012,.89,1,.006),0x916039,0,.135,0);
    p.bake(group);
    fries(p,group,true);
    group.children[1].position.y=.10;
  });
}

export function friesPortion():T.Group {
  return build("Fries portion",(p,group)=>fries(p,group,false));
}

export function basket():T.Group {
  return build("Frying basket",(p,group)=>{
    // Tapered oval basket fits the existing kawali and dips below the oil line.
    for(let i=0;i<4;i++){
      const rim=new T.TorusGeometry(.416+i*.021,i===3?.016:.008,6,36);
      rim.rotateX(Math.PI/2).scale(1,1,.755);
      p.add(rim,i===3?0xe2f3fc:0x9eacbd,0,-.085+i*.057,0);
    }
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12, c=Math.cos(a),s=Math.sin(a);
      p.rod([.416*c,-.085,.314*s],[.479*c,.086,.362*s],.007);
    }
    for(let i=-5;i<=5;i++){
      const t=i/6, edge=Math.sqrt(1-t*t);
      p.rod([.416*t,-.084,-.314*edge],[.416*t,-.084,.314*edge],.006);
      p.rod([-.416*edge,-.084,.314*t],[.416*edge,-.084,.314*t],.006);
    }
    for(const side of [-1,1]){
      p.rod([-.442,.079,side*.126],[-.718,.186,side*.035],.016);
    }
    p.rod([-.69,.175,0],[-1.05,.31,0],.057,0x9e2116);
    p.rod([-.689,.174,0],[-.73,.19,0],.06,0x303343);
    p.bake(group);
  });
}

// Exactly two vendor-side bowls. Customer jars stay on their separate shelf.
// These centres leave air between the bowls and clear the pan and ketchup bottle.
export const PLAYER_DIP_SLOTS = Object.freeze([1.54,2.45].map(x=>Object.freeze({x,z:1.43})));

export function createPlayerDipBowl(i:number): T.Group {
  if(i!==0&&i!==1)throw new RangeError("Unknown mild player sauce bowl "+i);
  const suka=i===0;
  const liquid=suka?0xe7c899:0x713818;
  const edge=suka?0xf5d8a6:0x9d5b2c;
  const reflection=suka?0xffe8bf:0xc78844;
  return build("Sawsawan bowl "+i,(p,group)=>{
    // Short glazed foot, cream stoneware, and separate colored rim and liquid.
    p.add(new T.CylinderGeometry(.162,.167,.022,32),0xc5ad84,0,1.01,0);
    p.add(new T.CylinderGeometry(.238,.154,.19,40),0xfff0cf,0,1.1,0);
    p.add(new T.TorusGeometry(.195,.006,8,40).rotateX(Math.PI/2),0xbad4c3,0,1.094,0);
    p.add(new T.TorusGeometry(.232,.012,8,40).rotateX(Math.PI/2),0x188e93,0,1.196,0);
    p.bake(group); // Keep the original glaze on the ceramic and rim.
    p.add(new T.CylinderGeometry(.216,.216,.008,40),liquid,0,1.198,0);
    p.add(new T.TorusGeometry(.211,.003,6,40).rotateX(Math.PI/2),edge,0,1.202,0);
    // Plain Suka has no solids or chile. Two quiet arcs give both liquids a surface reflection.
    p.add(new T.TorusGeometry(.167,.0035,6,20,1.12).rotateX(-Math.PI/2).rotateY(2.3),reflection,0,1.204,0);
    p.add(new T.TorusGeometry(.179,.0025,6,14,.40).rotateX(-Math.PI/2).rotateY(2.06),reflection,0,1.204,0);
    p.bake(group,sauceFill);
  });
}

export function dips():T.Group {
  const group=new T.Group();group.name="Sawsawan";
  PLAYER_DIP_SLOTS.forEach(({x,z},i)=>{
    const bowl=createPlayerDipBowl(i);bowl.position.set(x,0,z);group.add(bowl);
  });
  return group;
}
