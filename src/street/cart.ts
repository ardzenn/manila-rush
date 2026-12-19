import * as T from "three";

import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function enamel(kind: "sign" | "tarp" | "steel") {
  const canvas = document.createElement("canvas");
  const w = canvas.width = 2048;
  const h = canvas.height = kind === "steel" ? 416 : 192;
  const ctx = canvas.getContext("2d")!;
  let seed = 573;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  const palette = kind === "steel" ? ["#697476","#aab1ae","#8d999b","#bac0b8"]
    : kind === "sign" ? ["#094850","#098380","#168c82","#075357"]
    : ["#203745","#365660","#496b71","#294650"];
  palette.forEach((c,i)=>gradient.addColorStop(i/3,c));
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,w,h);
  if (kind === "sign") {
    ctx.translate(w/2,h/2);
    ctx.lineJoin = "round";
    ctx.font = "900 148px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    Array.from("MERIENDA").forEach((letter,i)=>{
      ctx.save();
      ctx.translate((i-3.5)*126, 6 + random()*4);
      ctx.transform(1.15,0,-.125,1,0,0);
      ctx.rotate((random()-.5)*.06);
      ctx.lineWidth = 18;
      ctx.strokeStyle = "#382b2b";
      ctx.strokeText(letter,-3,6);
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#c23820";
      ctx.strokeText(letter,0,0);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff2b4";
      ctx.strokeText(letter,0,0);
      ctx.fillStyle = "#ffdf7b";
      ctx.fillText(letter,0,0);
      ctx.restore();
    });
    for(const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      for(let i=0;i<3;i++){
        const y = (i-1)*34;
        ctx.fillStyle = i===1 ? "#ffc639" : "#ffefd0";
        ctx.beginPath();
        ctx.moveTo(718,y-8);
        ctx.lineTo(970-Math.abs(y)*1.8,y);
        ctx.lineTo(718,y+8);
        ctx.fill();
      }
      ctx.beginPath();
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5-.5*Math.PI+.09;
        const r=j%2?29:66;
        ctx.lineTo(622+Math.cos(a)*r, Math.sin(a)*r);
      }
      ctx.closePath();
      ctx.strokeStyle="#b63022";
      ctx.lineWidth=9;
      ctx.stroke();
      ctx.fillStyle="#ffdc59";
      ctx.fill();
      ctx.restore();
    }
    ctx.resetTransform();
  }
  if(kind==="tarp"){
    for(let x=0;x<w;x+=128){
      const fold=ctx.createLinearGradient(x,0,x+128,0);
      fold.addColorStop(0,"#000f4277");
      fold.addColorStop(.08,"#c9f2ff50");
      fold.addColorStop(.7,"#c0ecff0a");
      fold.addColorStop(1,"#02143644");
      ctx.fillStyle=fold;
      ctx.fillRect(x,0,128,h);
    }
    ctx.fillStyle="#f5d079";
    ctx.fillRect(0,h-14,w,6);
  }
  for(let i=0;i<16000;i++){
    const x=random()*w, y=random()*h;
    ctx.fillStyle=random()>.48?"#ffffff":"#17150e";
    ctx.globalAlpha=random()*.14;
    ctx.fillRect(x,y,random()*(kind==="steel"?100:7),random()*1.6);
  }
  // Paint loss collects along the edges and near the corner rivets.
  if(kind!=="steel") for(let i=0;i<1250;i++){
    const x=random()*w, y=(random()<.5?0:h)+(random()-.5)*random()**3*h;
    ctx.fillStyle=random()>.5?"#eedcb6":"#352623";
    ctx.globalAlpha=random()*.65;
    for(let j=0;j<4;j++)ctx.fillRect(x+random()*13,y+random()*6,random()*6,random()*2);
  }
  if (kind !== "sign") {
    ctx.save();
    for (let i = 0; i < 180; i++) {
      const x = random() * w, y = random() * h, length = 24 + random() * (kind === "steel" ? 150 : 95);
      ctx.globalAlpha = 0.03 + random() * 0.08;
      ctx.strokeStyle = random() < 0.5 ? "#f4d29b" : "#294a53";
      ctx.lineWidth = 2 + random() * 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + length * 0.3, y - 4, x + length * 0.65, y + 4, x + length, y - 1); ctx.stroke();
    }
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:kind==="steel"?.54:.82,metalness:kind==="steel"?.32:0});
}

// Worktop geometry authored in Blender via MCP and converted from Z-up to Y-up.
function blenderWorktop(): T.BufferGeometry {
  const xyz = [-3.182,-0.03,0.622,-3.182,-0.012,0.64,-3.2,-0.012,0.622,-3.182,-0.012,0.622,-3.182,0.012,0.64,-3.182,0.03,0.622,-3.2,0.012,0.622,-3.182,0.012,0.622,-3.182,-0.03,-0.622,-3.2,-0.012,-0.622,-3.182,-0.012,-0.64,-3.182,-0.012,-0.622,-3.182,0.03,-0.622,-3.182,0.012,-0.64,-3.2,0.012,-0.622,-3.182,0.012,-0.622,3.182,-0.03,0.622,3.2,-0.012,0.622,3.182,-0.012,0.64,3.182,-0.012,0.622,3.182,0.03,0.622,3.182,0.012,0.64,3.2,0.012,0.622,3.182,0.012,0.622,3.182,-0.03,-0.622,3.182,-0.012,-0.64,3.2,-0.012,-0.622,3.182,-0.012,-0.622,3.182,0.03,-0.622,3.2,0.012,-0.622,3.182,0.012,-0.64,3.182,0.012,-0.622];
  const geometry = new T.BufferGeometry();
  const uv: number[] = [];
  for (let i=0;i<xyz.length;i+=3) uv.push(xyz[i]/6.4+.5,xyz[i+2]/1.28+.5);
  geometry.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex([18,21,4,18,4,1,26,29,22,26,22,17,28,12,5,28,5,20,2,6,14,2,14,9,10,13,30,10,30,25,8,0,3,8,3,11,11,3,2,11,2,9,1,4,7,1,7,3,3,7,6,3,6,2,5,12,15,5,15,7,7,15,14,7,14,6,13,10,11,13,11,15,15,11,9,15,9,14,24,8,11,24,11,27,27,11,10,27,10,25,12,28,31,12,31,15,15,31,30,15,30,13,29,26,27,29,27,31,31,27,25,31,25,30,16,24,27,16,27,19,19,27,26,19,26,17,28,20,23,28,23,31,31,23,22,31,22,29,21,18,19,21,19,23,23,19,17,23,17,22,0,16,19,0,19,3,3,19,18,3,18,1,20,5,7,20,7,23,23,7,4,23,4,21,8,24,16,8,16,0]);
  geometry.computeVertexNormals();
  return geometry;
}

export function createVendorWorktop(width: number): T.Mesh {
  const geometry=blenderWorktop();
  geometry.scale(width/6.4,.5,1.69/1.28);
  return new T.Mesh(geometry,enamel("steel"));
}

export function createCart(): T.Group {
  const cart=new T.Group();
  const parts:T.BufferGeometry[]=[];
  const red=0x8e3f30, dark=0x28302f, steel=0xa1adad, teal=0x294f4d, yellow=0xc09c55;
  function metal(g:T.BufferGeometry,x:number,y:number,z:number,color:number){
    const geo=g.index?g.toNonIndexed():g;
    const rgb=new Float32Array(geo.attributes.position.count*3);
    const c=new T.Color(color);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    geo.setAttribute("color",new T.BufferAttribute(rgb,3));
    parts.push(geo.translate(x,y,z));
  }
  function bar(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
    metal(new T.BoxGeometry(w,h,d),x,y,z,c);
  }
  function surface(g:T.BufferGeometry,m:T.Material,y:number,z:number){
    const mesh=new T.Mesh(g,m);
    mesh.position.set(0,y,z);
    mesh.receiveShadow=true;
    cart.add(mesh);
    return mesh;
  }
  bar(0,.665,0,6.26,.55,1.19,teal);
  bar(0,.37,0,6.32,.08,1.22,red);
  bar(0,.933,0,6.37,.065,1.25,red);
  bar(0,.416,.605,6.3,.015,.015,yellow);
  surface(new T.PlaneGeometry(6.24,.48),enamel("sign"),.66,.599);
  surface(blenderWorktop(),enamel("steel"),.97,0);
  const lamp=new T.MeshBasicMaterial({color:0xffefbc});
  for(const s of [-1,1]){
    for(const z of [-.52,.52]){
      bar(2.68*s,.28,z,.085,.32,.085,dark);
      metal(new T.TorusGeometry(.157,.045,8,28),2.68*s,.202,z,dark);
      metal(new T.CylinderGeometry(.12,.12,.065,24).rotateX(Math.PI/2),2.68*s,.202,z,steel);
      metal(new T.CylinderGeometry(.049,.049,.09,12).rotateX(Math.PI/2),2.68*s,.202,z,red);
      metal(new T.CylinderGeometry(.037,.037,2.3,12),3.04*s,2.12,z,red);
      for(const y of [1.06,2.9,3.12])metal(new T.CylinderGeometry(.049,.049,.065,12),3.04*s,y,z,steel);
    }
    for(const y of [.47,.85])for(const x of [3.04,2.16]){
      metal(new T.SphereGeometry(.018,8,6),s*x,y,.60,steel);
    }
    const x=1.86*s;
    bar(x,3.026,.42,.012,.38,.012,dark);
    metal(new T.CylinderGeometry(.047,.052,.095,12),x,2.83,.42,dark);
    metal(new T.CylinderGeometry(.06,.17,.066,24),x,2.803,.42,red);
    const bulb=surface(new T.SphereGeometry(.076,16,12),lamp,2.73,.42);
    bulb.position.x=x;
    bulb.scale.y=1.25;
    const glow=new T.PointLight(0xffb34b,.82,2.65);
    glow.position.set(x,2.67,.42);
    cart.add(glow);
  }
  bar(0,3.17,.42,6.3,.055,.055,red);
  const cloth=enamel("tarp");
  const roof=new T.PlaneGeometry(6.8,1.86,96,8).rotateX(-Math.PI/2);
  const p=roof.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,.13*(1-Math.abs(p.getZ(i)))+.012*Math.sin(p.getX(i)*24));
  roof.computeVertexNormals();
  surface(roof,cloth,3.25,0);
  const trim=new T.PlaneGeometry(6.8,.34,256,6);
  const t=trim.attributes.position;
  for(let i=0;i<t.count;i++){
    const x=t.getX(i), f=(.17-t.getY(i))/.34;
    const scallop=Math.abs(Math.sin((x+3.4)*Math.PI/.425));
    t.setY(i,.04-f*(.373+.11*scallop)-.045*Math.cos(.85*x));
    t.setZ(i,.016*Math.sin(x*24)+.025*f*scallop);
  }
  trim.computeVertexNormals();
  surface(trim,cloth,3.25,.93);
  const frame=surface(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.15}),0,0);
  frame.castShadow=true;
  return cart;
}
