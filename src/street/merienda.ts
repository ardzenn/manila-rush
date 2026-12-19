import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Geo = THREE.BufferGeometry;
const tau = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const trays: THREE.Group[] = [];
const sticks: THREE.Group[] = [];
const crusts: THREE.MeshStandardMaterial[] = [];
const steel = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.26, metalness:.26, side:THREE.DoubleSide});
const bamboo = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.76});

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Tileable noise fields separate broad fried patches from tiny batter bubbles.
function grain(seed: number, cells: number) {
  const rng = random(seed);
  const data = Float32Array.from({length: cells * cells}, rng);
  const read = (x:number, y:number) => data[x % cells + cells * (y % cells)];
  return (u:number, v:number) => {
    const x = Math.floor(u * cells), y = Math.floor(v * cells);
    const s = u * cells - x, t = v * cells - y;
    return (1-t) * ((1-s) * read(x,y) + s * read(x+1,y)) +
      t * ((1-s) * read(x,y+1) + s * read(x+1,y+1));
  };
}

function crust(index: number) {
  if (crusts[index]) return crusts[index];
  const size = 128, pixels = new Uint8Array(size * size * 4);
  const patch = grain(24, 7), crumb = grain(913, 23), pore = grain(462, 64);
  const rng = random(814);
  const [light, middle, dark] = [
    [0xfff6d8, 0xfbc76e, 0x9b4719],
    [0xffb226, 0xff6506, 0x9c2911],
    [0xf79940, 0xaa3913, 0x301117],
  ][index].map(c => new THREE.Color(c));
  const c = new THREE.Color();
  for (let i = 0; i < size*size; i++) {
    const u = (i % size) / size, v = Math.floor(i / size) / size;
    const n = patch(u,v) * .42 + crumb(u,v) * .27 + pore(u,v) * .2 + rng() * .11;
    const roast = clamp((n - .22) * 1.85 + [.0,.1,.07][index], 0, 1);
    if (roast < .64) c.copy(light).lerp(middle, roast / .64);
    else c.copy(middle).lerp(dark, (roast - .64) / .36);
    c.convertLinearToSRGB();
    pixels.set([c.r * 255, c.g * 255, c.b * 255, 255], 4 * i);
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return crusts[index] = new THREE.MeshStandardMaterial({
    vertexColors:true, map, bumpMap: map, bumpScale: [.045,.12,.055][index],
    roughness: [.52,.48,.32][index],
  });
}

function colorize(g: Geo, tint: (x:number,y:number,z:number,i:number) => THREE.Color) {
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i=0; i<p.count; i++) tint(p.getX(i), p.getY(i), p.getZ(i), i).toArray(colors, i*3);
  g.setAttribute("color", new THREE.BufferAttribute(colors,3));
  return g;
}

function batch(group: THREE.Group, pieces: Geo[], material: THREE.Material) {
  const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  pieces.forEach(p => p.dispose());
}

// Stamped serving pan with a rolled edge. Separate color bands keep the lip
// reflective even on devices where environment maps and shadows are disabled.
function pan() {
  const xyz:number[] = [], colors:number[] = [], indices:number[] = [];
  const profile = [
    [.053,0,0x596272], [.029,.02,0x939bad], [.016,.087,0xdbe4ef],
    [.011,.096,0x656478], [0,.103,0x919bab], [0,.117,0xfaffff],
    [.012,.126,0xf7feff], [.024,.123,0xb5c0ca], [.034,.111,0x536074],
    [.04,.09,0xd4dbe2], [.065,.032,0x73605b], [.081,.02,0x525060],
  ];
  const step = 6, ring = 4 * (step+1);
  profile.forEach(([inset,y,hex],j) => {
    for (let i=0; i<ring; i++) {
      const corner = Math.floor(i/(step+1));
      const a = (corner + (i%(step+1))/step) * tau/4;
      const x = (corner===0 || corner===3 ? .635 : -.635) + (.09-inset)*Math.cos(a);
      const z = (corner<2 ? .385 : -.385) + (.09-inset)*Math.sin(a);
      xyz.push(x,y,z);
      const reflection = .87 + .13*Math.sin(x*19 + z*15 + j*.3);
      colors.push(...new THREE.Color(hex).multiplyScalar(reflection).toArray());
      if (j>0) {
        const a = j*ring+i, b = j*ring+(i+1)%ring;
        indices.push(a-ring,b-ring,a,a,b-ring,b);
      }
    }
  });
  const end = xyz.length/3-ring;
  for(let i=1;i<ring-1;i++) indices.push(end,end+i+1,end+i);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g,steel);
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}

function fritter(index:number, radius:number, rnd:()=>number) {
  const g = new THREE.SphereGeometry(radius,13,9);
  const pos = g.attributes.position;
  const phase = rnd()*tau;
  const shape = index === 0 ? .81 : 1.06;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const bump = 1 + .032*Math.sin(x*88+phase)*Math.cos(y*60-z*83) +
      (index===0 ? .018 : .053)*Math.sin(167*x+83*y+phase)*Math.cos(z*136);
    pos.setXYZ(i,x*bump,y*bump*shape,z*bump);
  }
  g.computeVertexNormals();
  const value = .78 + rnd()*.33;
  const offset = rnd();
  colorize(g, (_x,y,_z,i) => {
    g.attributes.uv.setX(i, g.attributes.uv.getX(i)+offset);
    const color = new THREE.Color(0xffffff).multiplyScalar(value * clamp(.85+.39*y/radius,.45,1.08));
    return color;
  });
  return g.rotateY(rnd()*tau).rotateX(.38*(rnd()-.5));
}

function isaw(rnd:()=>number) {
  const points:THREE.Vector3[] = [];
  const size = .073 + rnd()*.012;
  for (let i=0;i<=64;i++) {
    const u=i/64, angle=u*4*tau;
    points.push(new THREE.Vector3(size*Math.sin(angle), .017*Math.cos(angle), -.344+.61*u));
  }
  const path = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(path, 88, .0365, 8, false);
  // Close the cut ends of the grilled coil.
  const ends = Array.from(g.index!.array);
  for(let i=1;i<7;i++) {
    const last=88*9;
    ends.push(0,i+1,i,last,last+i,last+i+1);
  }
  g.setIndex(ends);
  const shift = rnd();
  colorize(g, (_x,y,z,i) => {
    const u=g.attributes.uv.getX(i);
    g.attributes.uv.setX(i, u*5 + shift);
    const char = Math.pow(Math.abs(Math.sin(z*34 + shift*4)),14);
    return new THREE.Color(0xffefe0).multiplyScalar((1-.69*char)*(.98+6*y));
  });
  return g;
}

function build(index: number, full: boolean) {
  const group = new THREE.Group();
  const rnd = random(652+index);
  const food: Geo[] = [], rods: Geo[] = [];
  if (full) group.add(pan());
  const radius = [.078,.092,.056][index];
  const columns = [8,7,5][index];
  const spread = [ .153, .178, .232 ][index];
  const stack = full ? [columns,columns-1,columns-3] : [1];
  stack.forEach((count,layer) => {
    for (let i=0;i<count;i++) {
      const x=(i-(count-1)/2)*spread;
      const tilt=full ? .13+rnd()*.075-layer*.115 : 0;
      const yaw=full ? x*.18 + (rnd()-.5)*.16 + .065*Math.sin(layer*3) : 0;
      const y=full ? .071+radius+layer*radius*1.48 : 0;
      const z=full ? rnd()*.107 - layer*.055 : 0;
      const place = (g: Geo) => g.rotateX(-tilt).rotateY(yaw).translate(x,y,z);
      const handle = new THREE.CylinderGeometry(.009,.008,.964,7).rotateX(Math.PI/2).translate(0,0,.079);
      colorize(handle, (_x,_y,z) => new THREE.Color(z<0 ? 0xc38645 : 0xffda8c));
      rods.push(place(handle));
      // Contact shading under each row also works without realtime shadow maps.
      if (full && layer === 0) {
        const shade = new THREE.CircleGeometry(spread * .57, 18)
          .rotateX(-Math.PI / 2).scale(1, 1, .37 / (spread * .57))
          .translate(x, .021 + i * .0001, 0);
        colorize(shade, (_x,_y,_z,n) => new THREE.Color(n === 0 ? 0x1c1421 : 0x413642));
        rods.push(shade);
      }
      if(index===2) {
        food.push(place(isaw(rnd)));
      } else {
        for(let k=0;k<4;k++) {
          const ball=fritter(index,radius*(.94+rnd()*.105),rnd);
          ball.translate((rnd()-.5)*.013,(rnd()-.5)*.017,-.397+radius*(1+k*1.94));
          food.push(place(ball));
        }
      }
    }
  });
  batch(group,rods,bamboo);
  batch(group,food,crust(index));
  return group;
}

export function createTray(index:number): THREE.Group {
  return (trays[index] ??= build(index,true)).clone();
}

export function createStick(index:number): THREE.Group {
  return (sticks[index] ??= build(index,false)).clone();
}

/** Cut one actual cooked fritter from the same recipe/material as the shelf art. */
export function createTrayFritter(index:number): THREE.Group {
  if (index !== 0 && index !== 1) throw new RangeError("Expected fish ball or kwek-kwek");
  const group = new THREE.Group();
  batch(group,[fritter(index,index===0?.078:.092,random(1207+index))],crust(index));
  return group;
}
