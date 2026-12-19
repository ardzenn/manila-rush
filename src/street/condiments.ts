import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const milk = 0xfff2cd, jade = 0x007c68, silver = 0xbad2d9, ice = 0xd9fff0
const red = 0xf33720, ink = 0x34202a

export function createCondiments(): THREE.Group {
  const group = new THREE.Group()
  group.name = 'Buko pandan & sawsawan'
  group.position.y = 1
  type Bucket = {mount:THREE.Group,solid:THREE.BufferGeometry[],glass:THREE.BufferGeometry[]};
  const buckets:Bucket[]=[];
  const prepare=(name:string, x:number,z:number):Bucket=>{
    const mount=new THREE.Group();mount.name=name;mount.position.set(x,0,z);group.add(mount);
    const part:Bucket={mount,solid:[],glass:[]};buckets.push(part);return part;
  };
  const left=prepare("Player bench cooler",-2.43,1.390);
  const right=prepare("Player bench condiments",.40,1.66);
  const ketchup=prepare("player-ketchup-bottle",3.16,1.246);
  let section=left;
  function put(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, transparent = false) {
    const geo = g.index ? g.toNonIndexed() : g
    const rgb = new THREE.Color(color)
    const data = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i)
    geo.setAttribute('color', new THREE.BufferAttribute(data, 3))
    geo.deleteAttribute('uv')
    ;(transparent ? section.glass : section.solid).push(geo.translate(x, y, z))
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=.012,clear=false) {
    put(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,clear)
  }
  function cyl(x:number,y:number,z:number,r:number,h:number,c:number,top=r,clear=false) {
    put(new THREE.CylinderGeometry(top,r,h,20),c,x,y,z,clear)
  }
  function rod(a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, r:number, color:number) {
    const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
    const g = new THREE.CylinderGeometry(r,r,v.length(),7).translate(0,v.length()/2,0)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()))
    put(g,color,...a)
  }
  function label(text:string,x:number,y:number,z:number,w:number,h:number,bg:string,fg:string) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 160
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0,0,512,160)
    ctx.strokeStyle = ctx.fillStyle = fg
    ctx.lineWidth = 7
    ctx.strokeRect(8,8,496,144)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = 'italic 1000 109px sans-serif'
    ctx.fillText(text,256,85,467)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}))
    panel.position.set(x,y,z)
    section.mount.add(panel)
  }

  // Low near-side cooler: visible under the food rail without occupying the prep tray.
  // The center moved inboard; the cup's existing landing mat is not moved.
  box(0,.058,0,.635,.116,.434,0x006c5a,.030)
  box(0,.123,0,.628,.042,.430,milk,.015)
  box(0,.344,-.015,.583,.399,.389,ice,.041,true)
  box(0,.320,-.015,.541,.346,.352,0x89c67a,.03)
  box(0,.499,-.015,.537,.015,.346,0xd2e5ac,.004)
  for(let i=0;i<18;i++){
    const a=i*2.398;
    const bits=new THREE.BoxGeometry(.043,.032,.034).rotateY(a).rotateZ(a*.41);
    if(i<10)put(bits,i%3===0?milk:0x318552,.214*Math.cos(a),.218+(i%4)*.066,.174);
    else put(bits,ice,.223*Math.sin(a),.503,-.015+.135*Math.cos(a));
  }
  box(0,.556,-.015,.617,.058,.422,jade,.023)
  box(0,.585,-.015,.568,.019,.381,0x2f9b72,.007)
  box(0,.604,-.047,.196,.025,.074,0x245b50,.008)

  // Small two-line cooler stripe, directly against the front above the tap.
  const sticker=document.createElement("canvas");
  sticker.width=360;sticker.height=160;
  const paint=sticker.getContext("2d")!;
  paint.fillStyle="#155548";paint.fillRect(0,0,360,160);
  paint.strokeStyle=paint.fillStyle="#fff1bf";paint.lineWidth=7;paint.strokeRect(7,7,346,146);
  paint.textAlign="center";paint.textBaseline="middle";paint.font="900 70px Arial, sans-serif";
  paint.fillText("BUKO",180,51,306);paint.fillText("PANDAN",180,113,324);
  const bukoMap=new THREE.CanvasTexture(sticker);
  bukoMap.colorSpace=THREE.SRGBColorSpace;
  const bukoBadge=new THREE.Mesh(new THREE.PlaneGeometry(.495,.142),new THREE.MeshBasicMaterial({map:bukoMap}));
  bukoBadge.name="Buko Pandan cooler label";
  bukoBadge.position.set(0,.485,.193);
  left.mount.add(bukoBadge);

  box(0,.043,.244,.350,.086,.212,0x257361,.025)
  for(let n=-3;n<=3;n++)box(n*.040,.085,.244,.016,.009,.166,silver,.003)
  rod([0,.317,.185],[0,.317,.278],.033,milk)
  cyl(0,.284,.278,.036,.065,milk)
  cyl(0,.248,.278,.027,.010,ink)
  box(0,.366,.277,.107,.035,.043,red,.009)
  const bukoSpout=new THREE.Object3D();
  bukoSpout.name="buko-pandan-spout";
  bukoSpout.position.set(0,.243,.278);
  left.mount.add(bukoSpout);

  // Keep the original red squeeze bottle at the same point. The yellow bottles were decorations.
  section=ketchup;
  const ketchupHeight=.55;
  cyl(0,ketchupHeight/2,0,.131,ketchupHeight,red,.122)
  cyl(0,ketchupHeight+.044,0,.122,.088,red,.075)
  cyl(0,ketchupHeight+.111,0,.081,.049,milk)
  cyl(0,ketchupHeight+.21,0,.048,.15,red,.016)
  cyl(0,ketchupHeight*.54,0,.131,.125,milk)
  cyl(0,ketchupHeight*.54,0,.132,.059,red)
  label("KETCHUP",0,.279,.134,.246,.099,"#f4dfb4","#6d261c")
  const ketchupNozzle=new THREE.Object3D();
  ketchupNozzle.name="player-ketchup";ketchupNozzle.position.y=.835;
  ketchup.mount.add(ketchupNozzle);

  section=right;
  // Slightly splayed skewers in a ribbed tin.
  cyl(3.003,.176,-.051,.114,.352,silver,.132)
  cyl(3.003,.353,-.051,.125,.007,ink)
  for(let n=0;n<5;n++) cyl(3.003,.046+n*.061,-.051,.121+n*.003,.014,ice)
  for(let i=0;i<27;i++){
    const a=i*2.4, dx=.019*Math.sqrt(i)*Math.sin(a), dz=.019*Math.sqrt(i)*Math.cos(a)
    rod([3.003+dx,.345,-.051+dz],[3.003+dx*1.74,.76+.075*Math.cos(i*1.8),-.051+dz*1.65],
        .008,[0xffce78,0xfce3a1,0xc98b44][i%3])
  }

  function shelf(name:string,left:number,right:number) {
    section=prepare(name,0,0);
    const w=right-left, x=(left+right)/2;
    // Two hinged bays deliberately leave the original ready-food approach open.
    box(x,-.021,-1.010,w,.054,.440,0x365b60,.021);
    box(x,-.003,-1.209,w-.035,.032,.033,silver,.010);
    for (const px of [left+.17,right-.17]) {
      box(px,-.066,-.788,.086,.076,.112,0x31494b,.011);
      rod([px,-.25,-.626],[px,-.052,-1.128],.023,0x648282);
      rod([px,-.054,-.646],[px,-.054,-1.128],.023,ink);
      cyl(px,-.024,-.875,.027,.014,silver);
    }
  }
  shelf("Street sauce shelf left bay",.42,1.94);

  const flavours = [
    {id:"suka",text:["SUKA"],x:.78,paper:"#e9efd4",type:"#193f38",ac:0x88a98b,
      liquid:0xe4e7bb,reflection:0xf5ecd1},
    {id:"matamis",text:["MATAMIS"],x:1.59,paper:"#fff0be",type:"#54270f",ac:0xb9752c,
      liquid:0x78431e,reflection:0xc17c45},
  ] as const;

  function sauceSleeve(lines:readonly string[],x:number,paper:string,font:string,id:string) {
    const stamp = document.createElement("canvas");
    stamp.width=512;stamp.height=176;
    const ctx=stamp.getContext("2d")!;
    ctx.fillStyle=paper;ctx.fillRect(0,0,512,176);
    ctx.strokeStyle=ctx.fillStyle=font;ctx.lineWidth=8;
    ctx.strokeRect(9,9,494,158);
    ctx.textAlign="center";ctx.textBaseline="middle";
    const dense=lines.length>1;
    for(const [i,line] of lines.entries()) {
      ctx.font=dense?"900 76px Arial, sans-serif":"900 119px Arial, sans-serif";
      ctx.fillText(line,256,dense?51+73*i:92,471);
    }
    const map=new THREE.CanvasTexture(stamp);map.colorSpace=THREE.SRGBColorSpace;
    const wrapper=new THREE.MeshBasicMaterial({map});
    const radius=.174,arc=Math.PI*.72;
    const yaw=-Math.atan2(x,5.48+1.01);
    // Two paper panels follow the actual glass; no floating board or arm occluder.
    for(const [side,angle] of [["Vendor",yaw],["Customer",yaw+Math.PI]] as const){
      const geometry=new THREE.CylinderGeometry(radius,.146,dense ? .103 : .094,20,1,true,angle-arc/2,arc);
      const panel=new THREE.Mesh(geometry,wrapper);
      panel.name=side+" jar label · "+id;panel.position.y=.186;
      section.mount.add(panel);
    }
  }

  // Only the two mild sauces live here; both spicy sauces stay on the vendor side.
  for(const f of flavours) {
    section=prepare("Customer sauce jar · "+f.id,f.x,-1.01);
    const liquid=new THREE.Object3D();
    liquid.name=f.id+"-liquid";
    liquid.position.y=.270;
    section.mount.add(liquid);
    // The mouth stays wide enough for the existing dip, but the base and sleeve are tapered.
    cyl(0,.016,0,.120,.020,silver);
    put(new THREE.CylinderGeometry(.181,.119,.280,26,1,true),ice,0,.159,0,true);
    cyl(0,.145,0,.111,.246,f.liquid,.166);
    cyl(0,.269,0,.166,.002,f.reflection);
    put(new THREE.TorusGeometry(.181,.0075,7,30).rotateX(Math.PI/2),silver,0,.306,0);
    put(new THREE.TorusGeometry(.132,.005,5,28).rotateX(Math.PI/2),f.ac,0,.082,0);
    for(const theta of [-1.03,.44,2.11]) {
      const x=Math.cos(theta),z=Math.sin(theta);
      rod([x*.137,.095,z*.137],[x*.166,.26,z*.166],.0045,f.reflection);
    }
    if(f.id==="matamis"){
      // Restrained amber glints on the dark sweet glaze; no vinegar solids.
      for(const [x,z] of [[-.065,.067],[.035,.022],[.090,-.035]]){
        box(x,.2705,z,.044,.002,.007,f.reflection,.001);
      }
    }
    sauceSleeve(f.text,f.x,f.paper,f.type,f.id);
  }

  for(const b of buckets){
    const opaque=new THREE.Mesh(mergeGeometries(b.solid),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.34}));
    opaque.castShadow=opaque.receiveShadow=true;
    b.mount.add(opaque);
    if(b.glass.length){
      b.mount.add(new THREE.Mesh(mergeGeometries(b.glass),
        new THREE.MeshStandardMaterial({vertexColors:true,roughness:.09,transparent:true,opacity:.2,depthWrite:false})));
    }
  }
  return group
}
