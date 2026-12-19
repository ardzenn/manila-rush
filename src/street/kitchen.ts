import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const ink = 0x24192c;
const cream = 0xfff2cf;
const mango = 0xffbb1a;
const coral = 0xfa4139;
const teal = 0x00b4a2;
const steel = 0x9bb4c5;
const lime = 0x80d22b;
const colors = [coral, mango, teal];
const enamel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.67 });

// Bake the sculpted components into one draw call per appliance or carried dish.
class Model {
  private pieces: THREE.BufferGeometry[] = [];

  private piece(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const mesh = shape.index ? shape.toNonIndexed() : shape;
    if (mesh !== shape) shape.dispose();
    mesh.deleteAttribute("uv");
    mesh.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const c = new THREE.Color(color);
    const vertices = new Float32Array(mesh.attributes.position.count * 3);
    for (let i = 0; i < vertices.length; i += 3) c.toArray(vertices, i);
    mesh.setAttribute("color", new THREE.BufferAttribute(vertices, 3));
    this.pieces.push(mesh);
  }

  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0, ry = 0, rz = 0) {
    const geo = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d);
    this.piece(geo, c, x, y, z, 0, ry, rz);
  }

  drum(c: number, x: number, y: number, z: number, top: number, h: number, bottom = top, rx = 0, rz = 0) {
    this.piece(new THREE.CylinderGeometry(top, bottom, h, top > .2 ? 24 : 12), c, x, y, z, rx, 0, rz);
  }

  oval(c: number, x: number, y: number, z: number, w: number, h: number, d = w) {
    this.piece(new THREE.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z);
  }

  finish() {
    const group = new THREE.Group();
    const geometry = mergeGeometries(this.pieces);
    for (const piece of this.pieces) piece.dispose();
    const mesh = new THREE.Mesh(geometry, enamel);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return group;
  }
}

function egg(m: Model, x: number, y: number, z: number, size: number) {
  m.oval(0xfffbeb, x, y, z, size, .2 * size, .84 * size);
  m.oval(0xfffbeb, x + .43 * size, y, z + .36 * size, size * .65, .17 * size, .61 * size);
  m.oval(0xff9e00, x, y + .19 * size, z, .47 * size, .38 * size);
  m.oval(cream, x - size * .16, y + size * .54, z + size * .04, .13 * size, .04 * size);
}

function skewers(m: Model, count: number, x: number, y: number, length: number) {
  for (let i = 0; i < count; i++) {
    const cx = x + length * .27 * (i - (count - 1) / 2);
    const dz = i % 2 ? .04 : -.02;
    m.drum(0xffcf74, cx, y, dz, length * .023, length, undefined, Math.PI / 2);
    for (let k = 0; k < 4; k++) {
      const z = dz + length * (k * .165 - .31);
      m.box(k % 2 ? 0xb6421a : 0xe56122, cx, y, z, .22 * length, .17 * length, .17 * length, .036, k % 2 ? .1 : -.1);
      m.box(0x722120, cx, y + .086 * length, z, .14 * length, .006, .025 * length, 0, .28);
    }
  }
}

function sundae(m: Model, x: number, y: number, z: number) {
  m.drum(0xbce6fb, x, y + .03, z, .13, .06, .19);
  m.drum(0x507fc2, x, y + .095, z, .075, .09);
  m.drum(0xeb6092, x, y + .19, z, .2, .14, .12);
  m.drum(0xffc928, x, y + .315, z, .24, .11, .2);
  m.drum(0xfff4ce, x, y + .42, z, .28, .1, .24);
  m.drum(0x98dfea, x, y + .48, z, .3, .045);
  m.oval(cream, x, y + .49, z, .265, .16);
  m.drum(0xe99d3b, x - .19, y + .68, z - .05, .037, .39, undefined, 0, .36);
  m.oval(0x9a47ec, x - .04, y + .64, z, .155, .145);
  m.box(0xffb825, x + .14, y + .61, z + .05, .17, .115, .18, .025, .5);
  m.oval(coral, x + .02, y + .78, z, .067, .068);
}

function plate(m: Model, x = 0, y = 0, z = 0) {
  m.drum(0x1768a4, x, y + .04, z, .39, .08, .24);
  m.drum(cream, x, y + .09, z, .4, .045, .39);
}

const dishes = new Map<number, THREE.Group>();
export function createDish(index: number): THREE.Group {
  const cached = dishes.get(index);
  if (cached) return cached.clone();
  const m = new Model();
  if (index === 2) {
    sundae(m, 0, 0, 0);
  } else {
    plate(m);
    if (index === 0) {
      m.oval(0xffdd99, -.135, .179, -.06, .17, .15);
      for (let i = 0; i < 3; i++)
        m.box(0x992c14, .125, .15 + .014 * i, -.18 + .085 * i, .245, .085, .105, .03, -.28);
      egg(m, .05, .175, .145, .16);
      m.oval(lime, -.205, .148, .16, .067, .06);
    } else {
      m.oval(0x239551, 0, .12, 0, .34, .024, .285);
      skewers(m, 3, 0, .19, .69);
    }
  }
  const result = m.finish();
  dishes.set(index, result);
  return result.clone();
}

function kawali(m: Model) {
  m.box(ink, 0, 1.1, 0, 1.38, .2, 1.24, .065);
  m.box(0xca221e, 0, 1.12, .613, 1.23, .135, .05, .025);
  for (const x of [-.43, .43]) m.drum(steel, x, 1.11, .65, .07, .07, undefined, Math.PI / 2);
  m.drum(0x2fc6ff, 0, 1.24, 0, .42, .09, .36);
  m.drum(ink, 0, 1.39, 0, .64, .24, .34);
  m.drum(steel, 0, 1.515, 0, .66, .04);
  m.drum(0x43313e, 0, 1.54, 0, .6, .02);
  m.box(ink, -.89, 1.54, .22, .8, .135, .17, .05, .25, -.13);
  m.box(coral, -1.065, 1.57, .26, .42, .15, .2, .055, .25, -.13);
  egg(m, -.14, 1.58, .035, .32);
  for (let i = 0; i < 3; i++)
    m.box(0xc04724, .275, 1.61, (i - 1) * .16, .32, .11, .135, .036, -.3);
  for (let i = 0; i < 3; i++) plate(m, 1.14, 1 + .08 * i, .03);
}

function grill(m: Model) {
  m.box(ink, 0, 1.22, 0, 1.87, .42, 1.09, .07);
  m.box(0x913027, 0, 1.23, .543, 1.69, .25, .035);
  for (let i = -3; i <= 3; i++) m.box(mango, .21 * i, 1.24, .565, .12, .075, .02);
  m.box(0xfd5421, 0, 1.43, 0, 1.75, .02, .98);
  for (let i = -4; i <= 4; i++) m.box(steel, 0, 1.46, i * .115, 1.84, .04, .044);
  skewers(m, 5, 0, 1.565, 1.12);
  for (const x of [-1.26, 1.26]) {
    m.drum(cream, x, 1.105, .14, .25, .21, .16);
    m.drum(x > 0 ? 0x932118 : 0xe57d21, x, 1.215, .14, .21, .015);
    m.drum(x > 0 ? coral : lime, x, 1.37, .14, .051, .39, undefined, 0, x > 0 ? -.35 : .35);
  }
}

function dessert(m: Model) {
  m.box(teal, 0, 1.07, 0, 1, .14, .94, .055);
  m.box(ink, 0, 1.1, -.35, .74, .16, .185, .04);
  for (const x of [-.39, .39]) m.drum(steel, x, 1.59, -.27, .05, .95);
  m.box(coral, 0, 2.02, -.12, .98, .14, .6, .06);
  m.drum(mango, 0, 1.88, -.05, .32, .19, .21);
  m.drum(ink, 0, 2.13, -.12, .095, .115);
  m.box(steel, .23, 2.2, -.12, .54, .07, .09);
  m.drum(coral, .49, 2.27, -.12, .072, .2);
  sundae(m, 0, 1.14, .17);
  for (const [x, color] of [[-1.3, 0xff6b72], [-.81, 0x9943bd], [.81, 0x66c742], [1.3, mango]]) {
    const h = Math.abs(x) > 1 ? .37 : .53;
    m.drum(color, x, 1 + h / 2, 0, .21, h);
    m.drum(cream, x, 1 + h * .55, 0, .215, .11);
    m.drum(steel, x, 1 + h, 0, .224, .07);
    m.oval(ink, x, 1.055 + h, 0, .07, .05);
  }
}

function paintedSign(index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#271b35";
  ctx.fillRect(0, 0, 640, 160);
  ctx.strokeStyle = "#fff2ca";
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 620, 140);
  ctx.translate(320, 80);
  ctx.transform(1, 0, -.12, 1, 0, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = document.fonts?.check('96px "Lilita One"')
    ? '96px "Lilita One", "Arial Black", sans-serif'
    : "900 96px sans-serif";
  ctx.shadowOffsetY = 6;
  ctx.shadowColor = "#d6343b";
  ctx.fillStyle = "#fff4cd";
  ctx.fillText(["TAPSILOG", "PORK BBQ", "HALO-HALO"][index], 0, 3, 442);
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = "#ffbb1a";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("★", -265, 0);
  ctx.fillText("★", 265, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.45, .615), new THREE.MeshBasicMaterial({ map }));
  sign.position.set(0, .51, .743);
  sign.rotation.x = -.16;
  return sign;
}

const stations = new Map<number, THREE.Group>();
export function createStation(index: number): THREE.Group {
  const cached = stations.get(index);
  if (cached) return cached.clone();
  const m = new Model();
  const accent = colors[index];
  m.box(ink, 0, .11, 0, 3.05, .22, 1.27, .05);
  m.box(accent, 0, .51, 0, 3.24, .81, 1.37, .085);
  m.box(ink, 0, .895, 0, 3.4, .155, 1.5, .05);
  m.box(cream, 0, .968, 0, 3.36, .065, 1.47, .032);
  for (const side of [-1, 1]) {
    m.box(cream, side * 1.47, .505, .696, .06, .61, .04);
    m.box(ink, side * 1.355, .505, .696, .06, .61, .04);
    m.box(ink, side * 1.617, .53, 0, .045, .42, .95);
    for (let i = -2; i <= 2; i++)
      m.box(accent, side * 1.646, .53, i * .165, .03, .34, .09);
  }
  [kawali, grill, dessert][index](m);
  const result = m.finish();
  result.add(paintedSign(index));
  stations.set(index, result);
  return result.clone();
}
