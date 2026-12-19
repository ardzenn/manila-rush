import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const red = 0xe62e32;
const blue = 0x007c9c;
const gold = 0xffb91e;
const ivory = 0xfff4cd;
const steel = 0xc7d7dd;
const dark = 0x122339;
const black = 0x141426;
const pi = Math.PI;

type Finish = "enamel" | "chrome" | "rubber" | "lights";

// Bake the trim into the body, leaving just the four axles free to turn.
function builder(group: THREE.Group, materials: Record<Finish, THREE.Material>) {
  const batches = new Map<Finish, THREE.BufferGeometry[]>();
  function add(geometry: THREE.BufferGeometry, color: number, finish: Finish) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry !== g) geometry.dispose();
    const c = new THREE.Color(color);
    const rgb = new Float32Array(g.getAttribute("position").count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish)!.push(g);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number,
               color: number, tilt = 0, finish: Finish = color === steel ? "chrome" : "enamel") {
    add(new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), color, finish);
  }
  function tube(a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, radius: number, color = steel,
                finish: Finish = color === steel ? "chrome" : "enamel", segments = 8) {
    const start = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(start);
    const g = new THREE.CylinderGeometry(radius, radius, dir.length(), segments);
    g.translate(0, dir.length() / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    add(g.translate(...a), color, finish);
  }
  function finish() {
    for (const [key, geometries] of batches) {
      const mesh = new THREE.Mesh(mergeGeometries(geometries), materials[key]);
      mesh.castShadow = key !== "lights";
      mesh.receiveShadow = true;
      group.add(mesh);
      for (const g of geometries) g.dispose();
    }
  }
  return { add, box, tube, finish };
}

function sign(text: string, ratio: number, mural = false) {
  const canvas = document.createElement("canvas");
  canvas.height = 128;
  canvas.width = Math.round(ratio * canvas.height);
  const w = canvas.width;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = mural ? "#00748c" : "#ffd44a";
  ctx.fillRect(0, 0, w, 128);
  if (mural) {
    for (const [offset, color] of [[0, "#ffb00d"], [18, "#e63037"], [38, "#371943"]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(offset, 128);
      ctx.lineTo(w * 0.24 + offset, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w * 0.76 + offset, 128);
      ctx.fill();
    }
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side === -1 ? w * 0.11 : w * 0.89, 64);
      ctx.fillStyle = "#ffdc32";
      ctx.beginPath();
      for (let i = 0; i < 32; i++) {
        const r = i % 2 ? 21 : 48;
        ctx.lineTo(Math.cos(i * pi / 16) * r, Math.sin(i * pi / 16) * r);
      }
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.strokeStyle = mural ? "#ffe49a" : "#291b2c";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, w - 8, 120);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = mural ? "italic 1000 99px sans-serif" : "900 90px sans-serif";
  if (mural) {
    ctx.fillStyle = "#da3733";
    ctx.fillText(text, w / 2 + 4, 72, w * 0.68);
  }
  ctx.fillStyle = mural ? "#fff4c4" : "#1c1327";
  ctx.fillText(text, w / 2, 66, w * (mural ? 0.68 : 0.9));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map });
}

/** Philippine long-wheelbase jeep. Nose at +X, passenger side at +Z, ground at zero. */
export function createJeepney(): THREE.Group {
  const group = new THREE.Group();
  group.name = "Maynila Express";
  const materials = {
    enamel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 }),
    chrome: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.23, metalness: 0.36 }),
    rubber: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 }),
    lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  const { add, box, tube, finish } = builder(group, materials);
  function label(x: number, y: number, z: number, w: number, h: number, angle: number, mat: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
    group.add(mesh);
  }
  const mural = sign("MAYNILA", 5.2, true);
  const route = sign("MAYNILA", 8);
  const plate = sign("MNL  728", 3.6);
  box(-0.1, 0.58, 0, 5.14, 0.27, 1.54, black);
  box(-0.56, 0.78, 0, 4.12, 0.26, 1.82, blue);
  box(-0.57, 0.93, 0, 4.06, 0.08, 1.74, dark);
  box(-0.58, 2.23, 0, 4.19, 0.12, 1.97, red);
  box(-0.58, 2.31, 0, 4.03, 0.06, 1.84, ivory);
  box(-0.58, 2.16, 0, 4.22, 0.055, 2, steel);
  box(-2.65, 0.42, 0, 0.3, 0.1, 1.87, steel);
  box(-2.66, 0.49, 0, 0.26, 0.035, 1.12, dark);
  box(1.99, 1.01, 0, 1.18, 0.57, 1.26, red);
  box(1.99, 1.33, 0, 1.23, 0.1, 1.32, red);
  box(2, 1.39, 0, 1.19, 0.025, 0.12, steel);
  box(1.46, 1.16, 0, 0.15, 0.54, 1.82, blue);
  // Split blue windshield, pitched back under the destination board.
  box(1.4, 1.79, 0, 0.055, 0.8, 1.77, 0x27506b, 0.19);
  for (const z of [-0.89, 0, 0.89]) box(1.44, 1.79, z, 0.075, 0.81, 0.048, steel, 0.19);
  box(1.52, 2.21, 0, 0.12, 0.29, 1.79, dark);
  label(1.582, 2.21, 0, 1.72, 0.225, pi / 2, route);
  box(2.605, 1, 0, 0.07, 0.6, 0.84, steel);
  for (let i = -3; i <= 3; i++) box(2.645, 1, i * 0.105, 0.02, 0.43, 0.061, black);
  box(2.66, 0.62, 0, 0.21, 0.18, 1.99, steel);
  label(2.77, 0.62, 0, 0.48, 0.14, pi / 2, plate);
  tube([2.76, 0.88, -0.58], [2.76, 0.88, 0.58], 0.036);
  for (const side of [-1, 1]) {
    const z = 0.93 * side;
    // Passenger benches, open rear step, grab handles and luggage rack.
    box(-1.05, 1.06, 0.65 * side, 2.98, 0.16, 0.41, 0x742d36);
    box(-2.58, 1.1, 0.67 * side, 0.1, 0.74, 0.54, red);
    tube([-2.67, 0.5, 0.46 * side], [-2.67, 2.15, 0.46 * side], 0.036);
    box(-2.644, 1.13, 0.78 * side, 0.044, 0.2, 0.15, 0xff2b20, 0, "lights");
    tube([-2.53, 2.465, z * 0.89], [1.18, 2.465, z * 0.89], 0.025);
    for (const x of [-2.52, -1.31, -0.07, 1.17]) {
      tube([x, 2.31, z * 0.89], [x, 2.465, z * 0.89], 0.023);
    }
    box(-1.06, 1.17, z, 3.08, 0.62, 0.085, blue);
    box(-1.06, 1.48, z, 3.16, 0.065, 0.13, steel);
    box(-1.06, 1.42, z, 3.1, 0.055, 0.11, gold);
    for (const x of [-2.56, -1.56, -0.55, 0.43]) box(x, 1.82, z, 0.085, 0.73, 0.09, red);
    tube([-2.57, 1.65, z], [0.45, 1.65, z], 0.018);
    box(-1.06, 2.04, z, 3.08, 0.2, 0.09, gold);
    const angle = side === 1 ? 0 : pi;
    label(-1.06, 2.04, side * 0.979, 2.01, 0.194, angle, route);
    label(-0.94, 1.18, side * 0.982, 2.53, 0.44, angle, mural);
    box(0.91, 0.78, z, 0.91, 0.22, 0.1, red);
    box(0.84, 0.5, z, 1.01, 0.08, 0.29, steel);
    box(0.78, 1.08, side * 0.48, 0.52, 0.17, 0.49, dark);
    box(0.53, 1.32, side * 0.48, 0.13, 0.49, 0.49, dark, 0.08);
    tube([1.44, 1.65, z], [1.53, 1.79, side * 1.075], 0.022);
    box(1.53, 1.84, side * 1.075, 0.09, 0.2, 0.067, steel);
    // Chrome wheel arches with an enamel cap.
    for (const x of [-1.81, 1.95]) {
      box(x, 0.921, z, 0.85, 0.104, 0.32, red);
      for (const dir of [-1, 1]) {
        box(x + dir * 0.507, 0.78, z, 0.37, 0.10, 0.32, red, -dir * 1.01);
      }
      box(x, 0.906, side * 1.089, 0.855, 0.038, 0.02, steel);
    }
    box(2, 1.15, 0.665 * side, 0.96, 0.06, 0.025, gold);
    tube([2.52, 1.14, 0.532 * side], [2.66, 1.14, 0.532 * side], 0.153, steel, "chrome", 16);
    tube([2.66, 1.14, 0.532 * side], [2.68, 1.14, 0.532 * side], 0.115, 0xffefa7, "lights", 16);
    tube([2.76, 0.54, 0.49 * side], [2.76, 0.91, 0.49 * side], 0.04);
  }
  for (const x of [-2.52, -1.31, -0.07, 1.17]) {
    tube([x, 2.36, -0.84], [x, 2.36, 0.84], 0.024);
  }
  // Driver seated at the controls, visible through the open side of the cab.
  add(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 12).translate(0.72, 1.45, 0.45), 0x486778, "enamel");
  const driverHead = new THREE.SphereGeometry(1, 20, 14);
  const hpos = driverHead.getAttribute("position");
  for (let i = 0; i < hpos.count; i++) { const y = hpos.getY(i); const taper = 1 - 0.24 * Math.max(0, -y); hpos.setXYZ(i, hpos.getX(i) * taper, y, hpos.getZ(i) * taper); }
  driverHead.computeVertexNormals();
  add(driverHead.scale(0.155, 0.19, 0.13).translate(0.78, 1.75, 0.45), 0xb77c58, "enamel");
  add(new THREE.SphereGeometry(1, 12, 8).scale(0.16, 0.075, 0.135).translate(0.76, 1.89, 0.45), 0x242b30, "enamel");
  add(new THREE.SphereGeometry(1, 10, 8).scale(0.05, 0.045, 0.05).translate(0.92, 1.74, 0.45), 0xb77c58, "enamel");
  add(new THREE.SphereGeometry(1, 10, 8).scale(0.032, 0.019, 0.009).translate(0.84, 1.78, 0.58), ivory, "enamel");
  add(new THREE.SphereGeometry(1, 8, 6).scale(0.012, 0.016, 0.008).translate(0.85, 1.78, 0.591), dark, "enamel");
  box(0.84, 1.815, 0.58, 0.08, 0.014, 0.012, dark, -0.08);
  box(0.88, 1.68, 0.55, 0.055, 0.011, 0.012, 0x713f34, 0.04);
  add(new THREE.SphereGeometry(1, 10, 8).scale(0.04, 0.065, 0.025).translate(0.65, 1.75, 0.55), 0xa76a4c, "enamel");
  box(0.75, 1.6, 0.57, 0.18, 0.025, 0.03, 0xc7d1c0, -0.08);
  tube([0.78, 1.51, 0.58], [1.02, 1.39, 0.58], 0.065, 0x486778);
  tube([1.02, 1.39, 0.58], [1.17, 1.43, 0.55], 0.043, 0xb77c58);
  add(new THREE.TorusGeometry(0.13, 0.022, 6, 16).rotateY(pi / 2).translate(1.18, 1.43, 0.45), dark, "rubber");

  finish();

  const wheel = new THREE.Group();
  const rim = builder(wheel, materials);
  rim.tube([0, 0, -0.14], [0, 0, 0.14], 0.413, black, "rubber", 24);
  rim.tube([0, 0, 0.14], [0, 0, 0.15], 0.287, ivory, "enamel", 24);
  rim.tube([0, 0, 0.15], [0, 0, 0.16], 0.244, dark, "rubber", 24);
  rim.tube([0, 0, 0.16], [0, 0, 0.21], 0.129, steel, "chrome", 16);
  for (let i = 0; i < 6; i++) {
    const a = pi * i / 3;
    rim.box(0.173 * Math.cos(a), 0.173 * Math.sin(a), 0.17, 0.095, 0.055, 0.02, steel, a);
  }
  rim.finish();
  let index = 0;
  for (const side of [-1, 1]) {
    for (const x of [-1.81, 1.95]) {
      const tire = wheel.clone();
      tire.name = "wheel-" + index++;
      tire.position.set(x, 0.413, 0.87 * side);
      tire.scale.z = side;
      group.add(tire);
    }
  }
  return group;
}
