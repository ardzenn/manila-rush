import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

// A second camera can inspect the same actual objects while the drawer is open.
// Use the ordinary camera immediately after picking one up to see all drop targets.
export const REFILL_DRAWER_FOCUS = Object.freeze({
  eye:Object.freeze({x:2.02,y:3.04,z:3.48}),
  lookAt:Object.freeze({x:2.02,y:1.08,z:2.16}),
  horizontalHalf:.665,
  minFov:30,
});
export const REFILL_DRAWER_MOUNT = Object.freeze({x:2.02,y:1.001,z:2.056});
export const REFILL_DRAWER_NAMES = Object.freeze({
  handle:"refill-drawer-handle",
  ui:"refill-drawer-ui",
  "player:suka":"refill-suka-sachet",
  "player:tamis":"refill-matamis-sachet",
  "player:barbecue":"refill-barbecue-sachet",
  "player:sour-cream":"refill-sour-cream-sachet",
  "player:ketchup":"refill-ketchup-sachet",
  "player:fryer-oil":"refill-fryer-oil",
  "customer:suka":"refill-customer-suka-sachet",
  "customer:matamis":"refill-customer-matamis-sachet",
});
export type RefillDrawerPackId = Exclude<keyof typeof REFILL_DRAWER_NAMES,"handle"|"ui">;
type Form="bottle"|"pouch"|"packet"|"squeeze"|"jug";
type Design={
  id:RefillDrawerPackId;
  title:string;
  detail:string;
  form:Form;
  packageColor:number;
  stripe:number;
  paper:string;
  ink:string;
};
const DESIGNS:readonly Design[]=[
  {id:"customer:suka",title:"SUKA",detail:"STREET JAR",form:"bottle",packageColor:0xc7cd9b,stripe:0x526b93,paper:"#f0edd1",ink:"#344a71"},
  {id:"customer:matamis",title:"MATAMIS",detail:"STREET JAR",form:"bottle",packageColor:0x9f5c30,stripe:0xc2a047,paper:"#f2d896",ink:"#623a22"},
  {id:"player:barbecue",title:"BBQ",detail:"FRIES POWDER",form:"packet",packageColor:0xc65837,stripe:0x792e28,paper:"#f9d789",ink:"#58241c"},
  {id:"player:sour-cream",title:"SOUR CREAM",detail:"FRIES POWDER",form:"packet",packageColor:0xc7d4a2,stripe:0x387568,paper:"#f2edcb",ink:"#2b5145"},
  {id:"player:suka",title:"SUKA",detail:"PLAYER BOWL",form:"bottle",packageColor:0xe3d196,stripe:0x548e77,paper:"#e9efcd",ink:"#264c43"},
  {id:"player:tamis",title:"MATAMIS",detail:"PLAYER BOWL",form:"pouch",packageColor:0xaf6e37,stripe:0x533525,paper:"#f1c58d",ink:"#523423"},
  {id:"player:ketchup",title:"KETCHUP",detail:"PLAYER BOTTLE",form:"squeeze",packageColor:0xa83326,stripe:0xecb9a0,paper:"#f7d7a8",ink:"#693c25"},
  {id:"player:fryer-oil",title:"FRYING OIL",detail:"ONE MEASURE",form:"jug",packageColor:0xdeaa46,stripe:0x719070,paper:"#f4dfa9",ink:"#53412b"},
];

export function createPlayerRefillDrawer(){
  const root=new T.Group();
  root.name="Teal refill drawer";
  root.position.set(REFILL_DRAWER_MOUNT.x,REFILL_DRAWER_MOUNT.y,REFILL_DRAWER_MOUNT.z);
  const tray=new T.Group();
  tray.name="Actual pull-out carriage";
  root.add(tray);
  const lid=new T.Group();
  lid.name="Hinged enamel cover";
  lid.position.set(0,.128,-.152);
  root.add(lid);
  const resources=new Set<{dispose():void}>();
  const finishes=new Map<string,T.MeshStandardMaterial>();
  function finish(color:number,roughness=.58,metalness=.04){
    const key=[color,roughness,metalness].join(":");
    const material=finishes.get(key)??new T.MeshStandardMaterial({color,roughness,metalness});
    finishes.set(key,material);resources.add(material);
    return material;
  }
  function mesh(parent:T.Object3D,name:string,g:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
    resources.add(g);
    const m=new T.Mesh(g,mat);
    m.name=name;m.castShadow=m.receiveShadow=true;
    m.position.set(x,y,z);parent.add(m);
    return m;
  }
  function box(parent:T.Object3D,name:string,w:number,h:number,d:number,r:number,x:number,y:number,z:number,m:T.Material){
    return mesh(parent,name,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function cylinder(parent:T.Object3D,name:string,top:number,bottom:number,height:number,x:number,y:number,z:number,m:T.Material){
    return mesh(parent,name,new T.CylinderGeometry(top,bottom,height,24),m,x,y,z);
  }
  function point(parent:T.Object3D,name:string,x:number,y:number,z:number){
    const anchor=new T.Object3D();anchor.name=name;anchor.position.set(x,y,z);parent.add(anchor);
    return anchor;
  }
  function label(parent:T.Object3D,title:string,detail:string,paper:string,ink:string,x:number,y:number,z:number,w:number,h:number){
    if(typeof document==="undefined")return;
    const canvas=document.createElement("canvas");
    canvas.width=256;canvas.height=148;
    const g=canvas.getContext("2d");
    if(!g)return;
    g.fillStyle=paper;g.fillRect(0,0,256,148);
    g.fillStyle=ink;g.fillRect(10,10,236,8);g.fillRect(10,129,236,7);
    g.textAlign="center";g.textBaseline="middle";g.font="900 43px Arial,sans-serif";
    g.fillText(title,128,59,231);
    g.font="700 22px Arial,sans-serif";
    if(detail)g.fillText(detail,128,105,225);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;resources.add(map);
    const mat=new T.MeshBasicMaterial({map});resources.add(mat);
    mesh(parent,title+" printed wrapper",new T.PlaneGeometry(w,h),mat,x,y,z);
  }

  const enamel=finish(0x315b54,.48,.15), edge=finish(0x78968a,.46,.18);
  const wood=finish(0x534230,.75), liner=finish(0x83705a,.83);
  const dark=finish(0x252e2d,.70), brass=finish(0xb79458,.40,.35);
  const steel=finish(0x889d98,.42,.4);
  box(root,"Fixed counter attachment",1.092,.025,.300,.010,0,.014,-.025,dark);
  for(const side of [-1,1]){
    box(root,"Fixed side rail",.029,.101,.306,.008,side*.535,.059,-.024,enamel);
    box(root,"Brushed slider tongue",.012,.018,.301,.004,side*.515,.053,.005,steel);
    cylinder(root,"Cover hinge pin",.021,.021,.054,side*.442,.121,-.153,brass).rotateZ(Math.PI/2);
  }
  box(lid,"Lacquered hinged cover",1.079,.028,.306,.010,0,0,.153,enamel);
  box(lid,"Rolled raised front edge",1.028,.017,.016,.005,0,.009,.302,edge);
  const brand=new T.Group();brand.position.set(0,.017,.151);brand.rotation.x=-Math.PI/2;lid.add(brand);
  label(brand,"REFILL","VENDOR SUPPLIES","#af9660","#213c34",0,0,.001,.342,.098);

  box(tray,"Drawer liner",1.026,.024,.475,.010,0,.043,-.030,liner);
  for(const side of [-1,1]){
    box(tray,"Long raised drawer side",.032,.067,.481,.008,side*.520,.062,-.025,wood);
    box(tray,"Worn inner lip",.014,.010,.444,.003,side*.504,.101,-.027,brass);
  }
  box(tray,"Deep teak drawer face",1.081,.091,.035,.009,0,.058,.218,enamel);
  box(tray,"Brass finger pull recess",.243,.037,.007,.003,0,.061,.239,dark);
  box(tray,"Rolled drawer pull",.191,.016,.021,.006,0,.062,.251,brass);
  for(const x of [-.125,.125])cylinder(tray,"Pull pin",.008,.008,.006,x,.062,.241,steel).rotateX(Math.PI/2);
  box(tray,"Cross divider between reserves",1.004,.036,.017,.003,0,.065,-.024,wood);
  for(const x of [-.255,0,.255])box(tray,"Matched pocket divider",.013,.029,.406,.003,x,.064,-.026,wood);
  box(tray,"Back inner stop",1.022,.065,.027,.005,0,.063,-.258,wood);
  const handle=point(tray,REFILL_DRAWER_NAMES.handle,0,.063,.265);
  const uiAnchor=point(root,REFILL_DRAWER_NAMES.ui,-.118,.162,.031);
  const packets=new Map<RefillDrawerPackId,T.Group>();
  const availability=new Map<RefillDrawerPackId,boolean>();
  const hover=mesh(tray,"Grounded refill-packet highlight",new T.RingGeometry(.100,.111,36),new T.MeshBasicMaterial({
    color:0xffda8d,side:T.DoubleSide
  }),0,.061,0);
  resources.add(hover.material);
  hover.rotateX(-Math.PI/2);hover.visible=false;
  let hovered:RefillDrawerPackId|null=null;
  let fraction=0,disposed=false;
  function updatePackVisibility(){
    for(const [id,pack] of packets)pack.visible=fraction>.22&&availability.get(id)===true;
    const pack=hovered?packets.get(hovered):undefined;
    hover.visible=Boolean(pack?.visible);
    if(pack)hover.position.set(pack.position.x,.061,pack.position.z);
  }

  for(const [i,d] of DESIGNS.entries()){
    const pack=new T.Group();pack.name=REFILL_DRAWER_NAMES[d.id];
    pack.position.set((i%4-1.5)*.255,.156,i<4?-.145:.090);
    pack.userData.refillPackId=d.id;
    tray.add(pack);packets.set(d.id,pack);availability.set(d.id,true);
    const body=finish(d.packageColor,.49,.03), trim=finish(d.stripe,.49,.04), cream=finish(0xe9d6a5,.67);
    const fold=finish(0xd6c7a0,.55,.08);
    if(d.form==="packet"||d.form==="pouch"){
      pack.rotation.x=-.62;
      const h=d.form==="pouch"?.172:.152;
      const form=box(pack,d.form==="pouch"?"Folded sauce pouch":"Foil powder sachet",.172,h,.044,.018,0,-.012,0,body);
      form.rotateZ(d.form==="pouch"?-.04:.045);
      box(pack,"Pressed foil bottom seam",.177,.016,.042,.004,0,-h/2-.009,0,trim);
      box(pack,"Wrinkled top seal",.162,.013,.036,.004,0,h/2-.011,0,d.form==="pouch"?cream:trim);
      box(pack,"Printed narrow side rib",.010,h-.029,.005,.002,-.069,-.014,.021,fold);
      if(d.form==="pouch")cylinder(pack,"Pouch cap",.025,.026,.027,.049,h*.53,.006,trim);
      label(pack,d.title,d.detail,d.paper,d.ink,.005,-.011,.0225,.128,.081);
    }else if(d.form==="bottle"){
      pack.rotation.x=-.16;
      const street=d.id.startsWith("customer:");
      cylinder(pack,"Rounded refill bottle",street?.064:.055,street?.068:.062,.146,0,-.004,0,body);
      cylinder(pack,"Molded shoulders",.033,street?.064:.055,.035,0,.078,0,body);
      cylinder(pack,"Bottle cap and colour ring",.041,.038,.026,0,.104,0,trim);
      const front=street?.067:.058;
      label(pack,d.title,d.detail,d.paper,d.ink,0,.004,front,.111,.076);
    }else if(d.form==="squeeze"){
      pack.rotation.x=-.17;
      cylinder(pack,"Red ketchup refill",.043,.059,.144,0,-.012,0,body);
      cylinder(pack,"Cream twist cap",.034,.042,.028,0,.068,0,cream);
      cylinder(pack,"Short closed spout",.012,.031,.036,0,.091,0,body);
      label(pack,d.title,d.detail,d.paper,d.ink,0,-.012,.053,.100,.065);
    }else{
      pack.rotation.x=-.17;
      box(pack,"Square amber oil bottle",.153,.153,.112,.017,0,-.012,0,body);
      for(const y of [-.063,-.044,.046]){
        box(pack,"Molded grip reinforcement",.152,.007,.114,.003,0,y,0,fold);
      }
      cylinder(pack,"Oil cap",.033,.035,.028,.029,.081,0,trim);
      label(pack,d.title,d.detail,d.paper,d.ink,0,-.005,.057,.133,.072);
    }
  }

  function setOpenFraction(value:number){
    if(disposed)return;
    fraction=T.MathUtils.clamp(Number.isFinite(value)?value:0,0,1);
    tray.position.z=.17*fraction;
    lid.rotation.x=-1.42*fraction;
    updatePackVisibility();
  }
  setOpenFraction(0);
  return {
    root,handle,uiAnchor,
    packAnchor(id:RefillDrawerPackId){return packets.get(id)??null;},
    setOpenFraction,
    setOpen(open:boolean){setOpenFraction(open?1:0);},
    setHovered(id:RefillDrawerPackId|null){if(!disposed){hovered=id;updatePackVisibility();}},
    setPackAvailable(id:RefillDrawerPackId,available:boolean){
      if(!disposed&&packets.has(id)){availability.set(id,available);updatePackVisibility();}
    },
    dispose(){
      if(disposed)return;
      disposed=true;root.removeFromParent();packets.clear();availability.clear();hovered=null;
      for(const resource of resources)resource.dispose();
      resources.clear();finishes.clear();
    },
  };
}
