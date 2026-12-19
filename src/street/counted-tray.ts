import * as T from "three";
import { createTray, createStick, createTrayFritter } from "./merienda";
import { friesTray, friesPortion } from "./bites";
import { createKikiamTray, createKikiamPortion } from "./kikiam";

export type CountedFood = "fish-balls" | "kwek-kwek" | "isaw" | "fries" | "kikiam";
export interface CountedTray { readonly root:T.Group; setCount(count:number|null):void }
const layout = {
  "fish-balls": {food:0,cap:12,rows:3,floor:.027},
  "kwek-kwek": {food:1,cap:8,rows:2,floor:.027},
  "isaw": {food:2,cap:8,rows:2,floor:.027},
  "fries": {food:3,cap:8,rows:2,floor:.147},
  "kikiam": {food:4,cap:8,rows:2,floor:.127}
} as const;
const paper = new T.MeshStandardMaterial({color:0xebd2a2,roughness:.87});
const paperGeo = new T.BoxGeometry(.235,.012,.269);
const cellWidth = .297, usableDepth = .735;

export function createCountedTray(id: CountedFood, requestedCap:number): CountedTray {
  const cfg=layout[id];
  if (!cfg || !Number.isInteger(requestedCap) || requestedCap < 1 || requestedCap > cfg.cap)
    throw new RangeError("Unexpected counted tray capacity");
  // These verified factories clone cached props. Their first child is always the steel pan,
  // not a food batch; take only that child into the stock tray, without mutating a cached template.
  const baked=cfg.food===3?friesTray():cfg.food===4?createKikiamTray():createTray(cfg.food);
  const pan=baked.children[0];
  if (!pan) throw new Error("Counted tray requires the original empty pan geometry");
  const root=new T.Group();
  root.name="Counted stock tray: "+id;
  root.add(pan);
  const portion=cfg.food<=1?createTrayFritter(cfg.food):cfg.food===2?createStick(2):
    cfg.food===3?friesPortion():createKikiamPortion();
  const bounds=new T.Box3().setFromObject(portion);
  const size=bounds.getSize(new T.Vector3()), middle=bounds.getCenter(new T.Vector3());
  const spacingZ=usableDepth/cfg.rows;
  const fit=Math.min(1,.222/size.x,(spacingZ-.056)/size.z,.16/size.y);
  if (bounds.isEmpty() || !Number.isFinite(fit) || fit <= 0) throw new Error("Invalid tray portion size");
  const cells:T.Group[]=[];
  for(let i=0;i<requestedCap;i++) {
    const slot=new T.Group(), row=Math.floor(i/4), col=i%4;
    slot.name="Stock portion "+(i+1);
    slot.position.set((col-1.5)*cellWidth,cfg.floor,(cfg.rows-1)*spacingZ*.5-row*spacingZ);
    slot.visible=false;
    const food=portion.clone();
    food.scale.setScalar(fit);
    food.position.set(-middle.x*fit,-bounds.min.y*fit+(id==="fries"?.015:0),-middle.z*fit);
    if(id==="fries"){
      const servingPaper=new T.Mesh(paperGeo,paper);
      servingPaper.position.y=.006;slot.add(servingPaper);
    }
    slot.add(food);root.add(slot);cells.push(slot);
  }
  let shown=-1;
  return {root,setCount(count){
    // Unknown/HOLD renders an empty pan rather than fabricating stock.
    const next=count!==null&&Number.isSafeInteger(count)&&count>=0&&count<=cells.length?count:0;
    if(next===shown)return;
    shown=next;
    cells.forEach((slot,i)=>{slot.visible=i<shown;});
  }};
}
