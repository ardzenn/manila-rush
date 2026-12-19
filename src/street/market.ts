import parolUrl from "../assets/parol.glb?url";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const ink = "#203044";
const ochre = "#efab3f";
const cream = "#fff2cd";
const red = "#df3938";
const teal = "#0a9092";
const shops = [
  ["GUPIT NI BOY", "BARBERYA", "#166481", "#eca068"],
  ["MILA’S UKAY-UKAY", "DAMIT • SAPATOS • BAG", "#a73a68", "#d1b085"],
  ["TINAPAYAN", "MAINIT NA PANDESAL", "#de5330", "#ffbc57"],
  ["NANAY LUZ", "SARI-SARI STORE", "#bc2134", "#88aea8"],
  ["ALING CORA", "LUTONG BAHAY • SILOG", "#006f75", "#eca995"],
  ["TALIPAPA", "SARIWANG GULAY", "#247452", "#efb36a"],
  ["TAMBAYAN", "MERYENDA • PALAMIG", "#224a79", "#a5c2c5"],
] as const;

function texture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// All painted shop fronts share one texture, including the paper price cards,
// product labels and individual wire grilles over the display shelves.
function shopfronts(random: () => number) {
  return texture(512 * shops.length, 512, g => {
    for (const [name, subtitle, color, wall] of shops) {
      g.fillStyle = wall;
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = ink;
      g.fillRect(15, 15, 482, 166);
      g.fillStyle = color;
      g.fillRect(20, 20, 472, 148);
      // Layer translucent warm and cool marks under the lettering.
      for (let i = 0; i < 48; i++) { g.fillStyle = i % 3 ? "#ffe2ad18" : "#142b3b18"; g.fillRect(24 + (i * 73) % 430, 24 + (i * 41) % 136, 8 + (i % 5) * 5, 1 + i % 3); }
      g.strokeStyle = cream;
      g.lineWidth = 3;
      g.strokeRect(27, 27, 458, 134);
      g.textAlign = "center";
      g.font = 'italic 900 80px "Lilita One", Impact, sans-serif';
      g.fillStyle = ink;
      g.fillText(name, 260, 107, 424);
      g.fillStyle = cream;
      g.fillText(name, 256, 102, 424);
      g.font = '900 34px sans-serif';
      g.fillStyle = "#ffde66";
      g.fillText(subtitle, 256, 143, 415);
      g.fillStyle = "#162031";
      g.fillRect(26, 190, 460, 322);
      g.fillStyle = "#46332f";
      g.fillRect(49, 199, 297, 306);
      for (let row = 0; row < 4; row++) {
        const base = 272 + row * 60;
        g.fillStyle = "#ae7150";
        g.fillRect(45, base, 307, 8);
        for (let j = 0; j < 14; j++) {
          const x = 52 + j * 21;
          const height = 22 + random() * 30;
          g.fillStyle = [cream, ochre, red, teal, "#814064"][Math.floor(random() * 5)];
          g.fillRect(x, base - height, 17, height);
          g.fillStyle = "#ffffff7d";
          g.fillRect(x, base - height + 5, 17, 7);
          g.fillRect(x + 2, base - height + 2, 3, height - 4);
        }
      }
      g.fillStyle = "#121d27c9";
      for (let x = 42; x < 356; x += 20) g.fillRect(x, 199, 2, 295);
      for (let y = 200; y < 482; y += 22) g.fillRect(42, y, 315, 2);
      g.fillStyle = cream;
      g.fillRect(372, 302, 100, 66);
      g.fillStyle = color;
      g.font = "bold 22px sans-serif";
      g.fillText("OPEN", 422, 344);
      for (let j = 0; j < 4400; j++) {
        g.fillStyle = j % 2 ? "#f7e2b920" : "#100a1726";
        g.fillRect(random() * 512, random() * 512, 1 + random() * 3, random() * 3);
      }
      g.translate(512, 0);
    }
  });
}

function pavement(random: () => number) {
  return texture(2048, 1024, g => {
    g.fillStyle = "#535856";
    g.fillRect(0, 0, 2048, 512);
    g.fillStyle = "#a59c89";
    g.fillRect(0, 512, 2048, 512);
    for (let y = 512; y < 1024; y += 128) {
      for (let x = 0; x < 2048; x += 160) {
        g.fillStyle = random() > 0.5 ? "#47465513" : "#fff7dc13";
        g.fillRect(x, y, 160, 128);
        g.strokeStyle = "#44454d66";
        g.strokeRect(x, y, 160, 128);
      }
    }
    for (let i = 0; i < 90; i++) {
      const x = random() * 2048;
      const y = random() * 1024;
      g.fillStyle = "#4236390a";
      g.beginPath();
      g.ellipse(x, y, 10 + random() * 125, 15 + random() * 48, random(), 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 0; j < 9; j++) g.lineTo(x + 6 * j, y + random() * 9 + j * 2);
      g.strokeStyle = "#332b3544";
      g.stroke();
    }
    // Local texture-only RNG preserves the placement and silhouettes of all existing shops.
    let roadSeed=41713;
    const speckle=()=>((roadSeed=(Math.imul(roadSeed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<4600;i++){
      const x=speckle()*2048,y=speckle()*510;
      g.fillStyle=i%3?"#1b242529":"#d4c7a62a";
      g.fillRect(x,y,1+speckle()*3,1+speckle()*2);
    }
    for(let i=0;i<22;i++){
      const x=speckle()*2048,y=50+speckle()*395;
      g.beginPath();g.moveTo(x,y);
      let px=x,py=y;
      for(let k=0;k<8;k++){
        px+=6+speckle()*12;py+=(speckle()-.51)*9;g.lineTo(px,py);
      }
      g.strokeStyle=i%4?"#25282673":"#c1b4a33a";g.lineWidth=i%4?1.8:1;g.stroke();
    }
    for(let i=0;i<15;i++){
      const x=speckle()*2048,y=30+speckle()*450,rx=28+speckle()*110,ry=6+speckle()*16;
      g.save();g.translate(x,y);g.scale(1,ry/rx);
      const shade=g.createRadialGradient(0,0,0,0,0,rx);
      shade.addColorStop(0,"#171e1f39");shade.addColorStop(.65,"#19212327");shade.addColorStop(1,"#18212300");
      g.fillStyle=shade;g.fillRect(-rx,-rx,2*rx,2*rx);g.restore();
    }

    for (let x = 0; x < 2048; x += 240) {
      g.fillStyle = "#c9c0a6";
      g.fillRect(x, 320, 127, 7);
    }
    g.fillStyle = "#b58e4e";
    g.fillRect(0, 480, 2048, 6);
    g.fillStyle = "#20243766";
    g.fillRect(0, 502, 2048, 12);
    for (let j = 0; j < 64000; j++) {
      g.fillStyle = j % 2 ? "#fff8ca27" : "#1c1c352c";
      g.fillRect(random() * 2048, random() * 1024, random() * 3, random() * 2);
    }
  });
}

export function createMarket(): T.Group {
  const market = new T.Group();
  market.name = "Talipapa";
  let seed = 123456;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const ground = new T.Mesh(new T.PlaneGeometry(32, 16),
    new T.MeshStandardMaterial({ map: pavement(random), roughness: 0.86 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -1);
  ground.receiveShadow = true;
  market.add(ground);

  const parts: T.BufferGeometry[] = [];
  function add(part: T.BufferGeometry, color: string) {
    const rgb = new T.Color(color);
    const colors = new Float32Array(part.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    part.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(part);
  }
  function box(x:number, y:number, z:number, w:number, h:number, d:number, color:string, pitch=0, roll=0) {
    add(new T.BoxGeometry(w,h,d).rotateX(pitch).rotateZ(roll).translate(x,y,z), color);
  }
  function line(a:T.Vector3, b:T.Vector3, radius:number, color=ink) {
    const dir = b.clone().sub(a);
    const geo = new T.CylinderGeometry(radius, radius, dir.length(), 6);
    geo.translate(0, dir.length()/2, 0);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), dir.normalize()));
    add(geo.translate(a.x,a.y,a.z), color);
  }

  const fronts: T.BufferGeometry[] = [];
  const palette = [cream, ochre, red, teal, "#539fbe", "#a45161"];
  box(0,0.06,-7.76,30,0.12,1.52,"#a59990");
  for (let i=0;i<50;i++) box(i*.6-15,.075,-7,.59,.15,.16,i%2? "#564f55":"#eab455");
  for (let i=0;i<7;i++) {
    const x=(i-3)*3.8;
    const [,,color,wall]=shops[i];
    const roof=5+random()*1.5;
    box(x,roof/2,-9.84,3.8,roof,3.26,wall);
    box(x,roof,-9.84,3.9,.14,3.95,ink,.08);
    const face=new T.PlaneGeometry(3.78,3.36);
    const uv=face.attributes.uv;
    for(let j=0;j<uv.count;j++) uv.setX(j,(i+uv.getX(j))/7);
    fronts.push(face.translate(x,1.8,-8.18));
    for(let j=0;j<3;j++) {
      const px=x+(j-1)*1.06;
      box(px,4.2,-8.16,.98,1.16,.13,ink);
      box(px,4.2,-8.08,.87,1,.06,j%2?"#507485":"#fbca87");
      box(px,4.2,-8.04,.045,1,.04,ink);
      box(px,4.2,-8.04,.9,.05,.04,ink);
      box(px,3.59,-8.02,1.04,.07,.18,ink); box(px,3.64,-7.93,1.02,.025,.025,"#9f8066");
      box(px-.24,4.47,-8.005,.035,.27,.01,j%2?"#718690":"#f9d6a2",0,-.35);
    }
    box(x,3.52,-8.04,3.83,.12,.62,"#8e8581");
    // Uneven strips of canvas sag between the two edge supports.
    for(let j=0;j<18;j++) {
      const px=x+(j-8.5)*.206;
      const sag=Math.sin(j/17*Math.PI)*.09;
      const fabric=i%2 && j%4<2 ? cream : color;
      box(px,2.245-sag,-7.69,.209,.045,1.23,fabric,.23);
      box(px,2.05-sag,-7.1,.208,.128,.045,fabric,.08);
    }
    for(const dx of [-1.82,1.82]) box(x+dx,1.13,-7.14,.046,2.04,.046,"#647880");
    box(x-.37,.5,-7.82,2.7,.76,.69,color);
    box(x-.37,.91,-7.81,2.83,.075,.76,"#ba7951");
    // Slatted panels below the counters pick up the neighboring shop colors.
    for (let j=0; j<13; j++) {
      box(x-1.57+j*.20,.49,-7.466,.035,.65,.032,i%2 ? "#ad704e" : "#a77555");
    }
    // Bread display and covered aluminum pans distinguish the food stalls.
    if (i===2) {
      box(x-.34,.98,-7.78,2.56,.08,.65,ochre);
      for (let row=0; row<2; row++) {
        for(let j=0;j<9;j++) {
          add(new T.SphereGeometry(.14,8,5).scale(.94,.69,.84).translate(
            x-1.45+j*.28,1.08+row*.12,-7.59-row*.24),row ? "#f5aa48":"#ffcd71");
        }
      }
      box(x-.34,1.49,-7.78,2.56,.06,.65,ochre);
      for (const dx of [-1.56,.88]) box(x+dx,1.22,-7.5,.045,.5,.05,ink);
    } else if (i===4) {
      for(let j=0;j<4;j++){
        const cx=x-1.32+j*.62;
        add(new T.CylinderGeometry(.28,.22,.26,12).translate(cx,1.08,-7.77),"#9ba9bb");
        add(new T.CylinderGeometry(.15,.29,.08,12).translate(cx,1.24,-7.77),"#dfe6e3");
        box(cx,1.31,-7.77,.12,.06,.10,ink);
      }
    } else {
      // Bottles, tins and fluttering sachet strips.
      for(let j=0;j<11;j++) {
        const px=x-1.58+j*.234;
        const h=.18+random()*.17;
        const bottle=palette[(i+j)%palette.length];
        box(px,.955+h/2,-7.65,.144,h,.144,bottle);
        box(px,.98+h,-7.65,.083,.068,.083,cream);
        box(px,1.05,-7.57,.14,.068,.02,cream);
        if (j<4) {
          for(let k=0;k<3;k++) box(px,1.91-k*.189,-7.22,.162,.177,.032,palette[(i+j+k)%palette.length],0,random()*.14);
        }
      }
    }
    box(x+1.38,.32,-7.45,.61,.4,.58,teal);
    for(let k=0;k<4;k++) box(x+1.38,.22+k*.079,-7.15,.53,.033,.03,ink);
  }

  // Power poles carry several independent spans and a lower washing line.
  for(let x=-13.3;x<13.4;x+=7.6) {
    box(x,2.72,-7.05,.12,5.44,.12,"#625856");
    box(x,3.65,-7.05,.12,.08,1.13,ink);
    box(x,.42,-7.05,.22,.83,.22,"#777579");
    if(x>10) continue;
    for(let k=0;k<4;k++){
      let last:T.Vector3|undefined;
      for(let j=0;j<=18;j++) {
        const t=j/18;
        const p=new T.Vector3(x+t*7.6,3.58+k*.13-(.41+k*.086)*4*t*(1-t),-7.6+k*.23);
        if(last) line(last,p,.012+k*.002);
        last=p;
        if(k===0 && (j===1 || j===17) && x!==-13.3) {
          const color=palette[(j+Math.round(x+16))%palette.length];
          const length=.38+random()*.2;
          box(p.x,p.y-length/2,p.z,.27,length,.044,color,.1,.055);
          for (const side of [-1,1]) {
            box(p.x+side*.15,p.y-.09,p.z,.115,.145,.048,color,0,side*.42);
            box(p.x+side*.085,p.y,p.z,.018,.087,.065,ochre);
          }
        }
      }
    }
  }
  const shopsMesh=new T.Mesh(mergeGeometries(fronts), new T.MeshStandardMaterial({map:shopfronts(random)}));
  const solids=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true}));
  solids.castShadow=true;
  solids.receiveShadow=true;
  shopsMesh.receiveShadow=true;
  market.add(shopsMesh,solids);
  // Blender-made capiz lanterns add a warm handmade accent to the market.
  new GLTFLoader().load(parolUrl, ({ scene }) => { [-4.2, 4.2].forEach(x => { const lantern = scene.clone(); lantern.position.set(x, 2.3, -4.2); lantern.scale.setScalar(0.7); market.add(lantern); }); }, undefined, (error) => console.warn("Parol asset unavailable:", error));
  return market;
}
