import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Action = "idle" | "cook" | "carry" | "cheer";

// This is portrait/rig presentation only. The stall owns who orders, when,
// the tray target, queue movement and every inventory/payment consequence.
export const CUSTOMER_POINT_SECONDS = 1.38;
const pointDown = new THREE.Vector3(0, -1, 0);

function pointWeight(elapsed: number, reduced: boolean) {
  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= CUSTOMER_POINT_SECONDS) return 0;
  if (reduced) return 1;
  const smooth = (t: number) => (t = THREE.MathUtils.clamp(t, 0, 1)) * t * (3 - 2 * t);
  return Math.min(smooth(elapsed / 0.25), smooth((CUSTOMER_POINT_SECONDS - elapsed) / 0.31));
}
type Part = THREE.Group;
type Shape = "smooth" | "humanHead" | "tailored" | "sleeve" | "round" | "box" | "ball" | "tube" | "taper" | "skirt" | "ring" | "tip" | "brow";
const ink = 0x21182c;
const white = 0xfff6db;
const gold = 0xc6923c;
const red = 0xa94d43;
const shapes = {
  smooth: new THREE.SphereGeometry(0.5, 24, 18),
  brow: (() => { const p = new THREE.Shape(); p.moveTo(-0.5, -0.18); p.quadraticCurveTo(-0.16, 0.36, 0.28, 0.23); p.quadraticCurveTo(0.46, 0.12, 0.5, -0.1); p.quadraticCurveTo(0.04, 0.02, -0.5, -0.18); return new THREE.ExtrudeGeometry(p, { depth: 0.7, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.35); })(),
  humanHead: (() => {
    // Shape the rounded cranium with a tapered jaw and raised cheeks.
    const geo = new THREE.SphereGeometry(0.5, 48, 36);
    const positions=geo.getAttribute("position");
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i), y=positions.getY(i), z=positions.getZ(i);
      const jaw=THREE.MathUtils.smoothstep(-y,.035,.49);
      const scalp=THREE.MathUtils.smoothstep(y,.2,.5);
      const front = THREE.MathUtils.smoothstep(z, 0.18, 0.42);
      const cheek = Math.exp(-((Math.abs(x) - 0.27) ** 2 / 0.035 + (y + 0.05) ** 2 / 0.035)) * front;
      const brow = Math.exp(-((Math.abs(x) - 0.205) ** 2 / 0.014 + (y - 0.17) ** 2 / 0.009)) * front;
      const socket = Math.exp(-((Math.abs(x) - 0.205) ** 2 / 0.012 + (y - 0.04) ** 2 / 0.007)) * front;
      const faceZ = z + Math.max(0, 0.49 - z) * front * 0.85;
      const bridge = (1.7 * Math.exp(-(x * x / 0.005 + (y - 0.01) ** 2 / 0.05)) + 2.2 * Math.exp(-(x * x / 0.003 + (y + 0.12) ** 2 / 0.004))) * front;
      const chin = Math.exp(-(x * x / 0.03 + (y + 0.32) ** 2 / 0.008)) * front;
      positions.setXYZ(i, x * (1 - 0.32 * jaw - 0.12 * scalp + 0.04 * cheek), y, faceZ - 0.05 * jaw * (1 - front) + 0.015 * cheek + 0.018 * brow - 0.012 * socket + 0.045 * bridge + 0.015 * chin);
    }
    geo.computeVertexNormals();
    return geo;
  })(),
  tailored: (() => {
    // A fitted torso with a soft chest plane and folds gathered at the waist.
    const outline = [[0, -0.5], [0.38, -0.5], [0.42, -0.47], [0.39, -0.35], [0.40, -0.20], [0.45, 0.03], [0.50, 0.26], [0.49, 0.35], [0.42, 0.42], [0.22, 0.49], [0, 0.50]].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(new THREE.SplineCurve(outline).getPoints(40), 32);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const front = THREE.MathUtils.smoothstep(z, 0.05, 0.36);
      const fold = 0.015 * Math.sin(y * 22 + x * 7) * Math.exp(-((y + 0.25) ** 2) / 0.035);
      p.setXYZ(i, x * (1 + 0.025 * Math.exp(-((y - 0.26) ** 2) / 0.015)), y, z - 0.18 * Math.max(0, z - 0.34) * front + fold * front);
    }
    geo.computeVertexNormals();
    return geo;
  })(),
  sleeve: new THREE.LatheGeometry([
    [0,-.5],[.37,-.5],[.40,-.45],[.42,-.25],[.47,.04],
    [.50,.28],[.43,.42],[.29,.50],[0,.50]
  ].map(([r,y])=>new THREE.Vector2(r,y)),14),
  round: new RoundedBoxGeometry(1, 1, 1, 1, 0.24),
  box: new THREE.BoxGeometry(),
  ball: new THREE.SphereGeometry(0.5, 12, 9),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  taper: new THREE.CylinderGeometry(0.5, 0.37, 1, 10),
  skirt: new THREE.CylinderGeometry(0.35, 0.5, 1, 14),
  ring: new THREE.TorusGeometry(0.415, 0.085, 6, 16),
  tip: (() => {
    // Swept, lightly ridged lock instead of a conical spike.
    const geo = new THREE.LatheGeometry([[0, -0.5], [0.34, -0.5], [0.48, -0.34], [0.5, -0.15], [0.42, 0.08], [0.27, 0.3], [0.05, 0.48], [0, 0.5]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y + 0.5;
      const ridge = 1 + 0.06 * Math.cos(3 * Math.atan2(z, x));
      p.setXYZ(i, x * ridge + 0.18 * t * t, y, z * ridge + 0.06 * t * t);
    }
    geo.computeVertexNormals();
    return geo;
  })(),
};
const material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.89,metalness:0});
// Subtle local-space brushwork keeps the portraits painterly as they move.
material.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPaintPos;");
  shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPaintPos = position;");
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPaintPos;\nfloat paintHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat paintNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(paintHash(i), paintHash(i + vec2(1.0, 0.0)), f.x), mix(paintHash(i + vec2(0.0, 1.0)), paintHash(i + vec2(1.0)), f.x), f.y); }");
  shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nfloat wash = paintNoise(vPaintPos.xy * vec2(6.0, 12.0) + vPaintPos.z * 2.0);\nfloat bristle = paintNoise(vPaintPos.xy * vec2(21.0, 53.0) + vPaintPos.z * 3.0);\ndiffuseColor.rgb *= mix(vec3(0.90, 0.92, 0.96), vec3(1.08, 1.05, 1.0), wash) * (0.94 + 0.12 * bristle);");
  };
const library = new Map<string, THREE.BufferGeometry>();

function group(parent: Part, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}

// Each rigid piece, including all of its painted details, costs one draw call.
// Bake once per costume, sharing the resulting buffers between repeat guests.
function sculpt(parent: Part, key: string, build: (stamp: Stamp) => void) {
  let geo = library.get(key);
  if (!geo) {
    const parts: THREE.BufferGeometry[] = [];
    const transform = new THREE.Object3D();
    build((shape, color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) => {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.rotation.set(rx, ry, rz);
      transform.updateMatrix();
      const source = shapes[shape];
      const chunk = source.index ? source.toNonIndexed() : source.clone();
      chunk.applyMatrix4(transform.matrix);
      chunk.deleteAttribute("uv");
      const rgb = new THREE.Color(color);
      const colors = new Float32Array(chunk.getAttribute("position").count * 3);
      for (let i = 0; i < colors.length; i += 3) { const p = chunk.getAttribute("position"), v = i / 3; const warm = shape === "humanHead" ? Math.exp(-((Math.abs((p.getX(v) - x) / w) - .28) ** 2 / .03 + ((p.getY(v) - y) / h + .06) ** 2 / .04)) * THREE.MathUtils.smoothstep((p.getZ(v) - z) / d, .12, .48) : 0; colors[i] = rgb.r * (1 + warm * .16); colors[i + 1] = rgb.g * (1 - warm * .05); colors[i + 2] = rgb.b * (1 - warm * .07); }
      chunk.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      parts.push(chunk);
    });
    geo = mergeGeometries(parts);
    library.set(key, geo);
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
type Stamp = (
  shape: Shape,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rz?: number,
  rx?: number,
  ry?: number,
) => void;

function bloom(s: Stamp, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    s("ball", white, x - Math.sin(a) * r * 0.56, y + Math.cos(a) * r * 0.56, z, r * 0.8, r, r * 0.46, a);
  }
  s("ball", gold, x, y, z + r * 0.24, r * 0.9, r * 0.9, r * 0.45);
}

// Keep changes local to each guest even when two share a costume.
const flush = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  const mat = material.clone();
  mat.color.setRGB(1 + 0.34 * t, 1 - 0.95 * t, 1 - 0.72 * t);
  mat.emissive.setRGB(0.21 * t, 0, 0);
  return mat;
});

function pesoNote(elbow: Part) {
  const note = group(elbow, 0, -0.35, -0.083);
  note.visible = false;
  note.name = "peso-note";
  note.rotation.set(1.42, 0.02, 0.12);
  sculpt(note, "payment:bill", s => {
    const green = 0x095a45;
    s("box", green, 0, 0, 0, 0.389, 0.194, 0.013);
    s("box", 0x80df92, 0, 0, 0, 0.369, 0.173, 0.016);
    s("ball", 0xffedaa, 0, 0, 0, 0.176, 0.166, 0.024);
    // Raised peso sign, readable even at gameplay distance.
    s("box", green, -0.027, 0, 0.014, 0.017, 0.127, 0.006);
    s("ring", green, 0.001, 0.028, 0.014, 0.082, 0.077, 0.058);
    for (const y of [0.017, 0.04]) s("box", green, 0, y, 0.016, 0.12, 0.011, 0.004);
    for (const side of [-1, 1]) {
      s("box", 0x299264, 0.137 * side, 0, 0.009, 0.022, 0.173, 0.004);
      s("ball", green, 0.137 * side, 0, 0.014, 0.064, 0.064, 0.01);
    }
  });
  return note;
}

/** Fictional Manila food-stall guests. These labels are not names of real people. */
export const featuredRegulars = [
  ["konsi_bando", "Konsi Bando"],
  ["tali_takes", "Tali Takes"],
  ["ate_sinta", "Ate Sinta"],
] as const;

export function createActor(kind: string, body?: "mika-masculine") {
  if (kind === "vendor") return createVendor();
  const thief = kind === "thief";
  const chef = kind === "nena";
  const student = kind === "estudyante";
  // Explicitly scoped to the named student guest; no face, hair or roster changes.
  const masculineMika = student && body === "mika-masculine";
  const driver = kind === "jeepney_driver";
  const elder = kind === "tita_lola";
  const tourist = kind === "balikbayan";
  const suit = kind === "office_worker";
  const bando = kind === "konsi_bando";
  const tali = kind === "tali_takes";
  const sinta = kind === "ate_sinta";
  const skin = bando ? 0xc77c50 : tali ? 0x9c593b : sinta ? 0xe5a877 : driver ? 0xb45f3b : tourist ? 0xcc7842 : student ? 0xd49a72 : elder ? 0xc78d69 : 0xbd815e;
  const shirt = bando ? 0xe8d4a5 : tali ? 0x18a89c : sinta ? 0xbf3c58 : thief ? 0x291f38 : chef
    ? white
    : student
      ? 0xf5f3e6
      : driver
        ? gold
        : elder
          ? 0xa45b72
          : tourist
            ? 0x00a78b
            : 0x344577;
  const pants = bando ? 0x3b343d : tali ? 0x333151 : sinta ? 0x57324d : chef ? 0x442039 : driver ? 0x324255 : tourist ? 0xe2af63 : 0x17213b;
  const hair = bando ? 0x382934 : tali ? 0x262239 : sinta ? 0x40222e : elder ? 0x988da6 : chef ? 0x371e31 : ink;
  const root = new THREE.Group();
  root.name = kind;
  const torso = group(root, 0, 0.81);
  const head = group(torso, 0, 0.69, 0.015);
  // Preserve gameplay rigs and reduce the exaggerated toy proportions.
  if (bando) head.scale.set(1.04, 0.98, 1);
  if (tali) head.scale.set(0.98, 1.02, 1);
  if (sinta) head.scale.set(0.99, 1.04, 0.99);
  head.scale.multiply(new THREE.Vector3(0.64, 0.82, 0.79));
  const eyes = group(head);
  const key = kind + ":";

  const face = sculpt(head, key + "skin", (s) => {
    s("humanHead", skin, 0, 0, 0, bando ? 0.508 : sinta ? 0.442 : 0.465,
      bando ? 0.431 : tali ? 0.483 : 0.457, 0.42);
    for (const side of [-1, 1]) { s("ball", skin, side * 0.223, -0.005, 0, 0.099, 0.133, 0.102); s("smooth", new THREE.Color(skin).multiplyScalar(0.70).getHex(), side * 0.238, -0.006, 0.052, 0.030, 0.075, 0.010, -side * 0.16); s("smooth", skin, side * 0.230, -0.018, 0.059, 0.012, 0.041, 0.009, -side * 0.12); }
    if (elder) for (const side of [-1, 1]) { const crease = new THREE.Color(skin).multiplyScalar(0.76).getHex(); s("smooth", crease, side * 0.13, -0.035, 0.213, 0.052, 0.005, 0.008, -side * 0.13); s("smooth", crease, side * 0.085, -0.09, 0.207, 0.009, 0.055, 0.008, side * 0.35); }
  });
  const brows = [-1, 1].map(side => {
    const brow = group(head, side * 0.102, 0.085, 0.214);
    sculpt(brow, key + "brow", s => {
      s("brow", hair, 0, 0, 0, bando ? 0.127 : sinta ? 0.101 : 0.117, bando ? 0.045 : 0.038, 0.025, sinta ? side * -0.12 : 0, 0, side < 0 ? Math.PI : 0);
        });
    return { brow, side };
  });
  const smile = sculpt(head, "mouth:happy", s => {
    s("ball", 0x6c1a27, 0, -0.122, 0.207, 0.112, 0.024, 0.023, 0.075);
    s("ball", white, 0, -0.115, 0.215, 0.083, 0.012, 0.013, 0.075);
  });
  const frown = sculpt(head, "mouth:frown", s => {
    for (const side of [-1, 1]) s("round", 0x591422, side * 0.035, -0.133, 0.215, 0.083, 0.024, 0.018, -side * 0.36);
  });
  sculpt(head, key + "portrait", s => {
    s("ball", hair, 0, 0.13, -0.05, 0.522, 0.345, 0.455);
    s("round", hair, 0, 0.038, -0.104, 0.493, 0.39, 0.296);
    for (const side of [-1, 1]) {
      const x = side * 0.223;
      s("round", hair, x * 0.949, 0.088, 0.077, 0.064, 0.188, 0.115, -side * 0.12);

      if (chef || elder) s("ring", elder ? white : gold, x * 1.07, -0.095, 0.04, 0.086, 0.126, 0.115);
      if (suit || tourist || elder) {
        const y = elder ? -0.018 : 0.02;
        s("ring", tourist ? gold : ink, side * 0.101, y, 0.232, 0.183, 0.125, 0.099);
        if (tourist) {
          s("round", 0x0a3757, side * 0.105, y, 0.236, 0.173, 0.124, 0.031);
          s("box", 0x50e0fa, side * 0.105, y + 0.018, 0.255, 0.094, 0.014, 0.006, 0.39);
        }
      }
    }
    if (suit || tourist || elder) s("box", tourist ? gold : ink, 0, 0.029, 0.24, 0.069, 0.018, 0.018);
    if (bando) {
      // Side-swept pompadour; hands stay free for the order and payment rig.
      s("ball", hair, -0.108, 0.247, 0.098, 0.396, 0.195, 0.366, 0.31);
      s("ball", 0x725160, -0.075, 0.297, 0.191, 0.244, 0.048, 0.083, 0.31);
      s("ball", hair, 0.154, 0.189, 0.109, 0.17, 0.145, 0.241, -0.46);
    } else if (tali) {
      // Backward cap and one visible earbud instead of a phone in the hand.
      s("ball", 0x58389c, 0, 0.23, -0.049, 0.566, 0.314, 0.497);
      s("round", 0x352651, 0.026, 0.176, -0.277, 0.383, 0.061, 0.341, 0.08);
      s("round", 0xb3ead7, 0.019, 0.247, 0.17, 0.123, 0.055, 0.047, 0.12);
      s("ball", white, 0.259, 0.007, 0.1, 0.081, 0.096, 0.077);
    } else if (sinta) {
      // Asymmetrical bob, a rolled silk scarf and amber drop earrings.
      s("round", hair, -0.218, -0.035, -0.023, 0.187, 0.439, 0.29, -0.12);
      s("ball", 0x733742, -0.131, 0.233, 0.135, 0.375, 0.113, 0.2, 0.38);
      s("round", hair, 0.207, 0.027, -0.038, 0.142, 0.314, 0.192, 0.13);
      for (const side of [-1, 1])
        s("ball", gold, side * 0.249, -0.103, 0.085, 0.059, 0.121, 0.055);
    } else if (thief) {
      s("ball",0x221b2f,0,.19,-.02,.585,.33,.53);
      s("tube",0x46345a,0,.139,0,.578,.085,.523);
      s("round",0x1a182c,0,-.114,.156,.447,.188,.2);
    }
    if (chef) {
      s("ball", hair, -0.064, 0.261, -0.168, 0.27, 0.245, 0.257);
      s("tube", red, -0.052, 0.23, -0.143, 0.228, 0.062, 0.208);
      s("ball", 0x51243a, -0.063, 0.187, 0.152, 0.325, 0.116, 0.126, 0.3);
      s("ball", hair, 0.127, 0.182, 0.115, 0.214, 0.151, 0.177, -0.56);
      s("ring", red, 0, 0.183, -0.027, 0.575, 0.539, 0.51, 0, 1.34);
      s("ball", red, -0.257, 0.212, 0.078, 0.109, 0.208, 0.087, 0.82);
      s("ball", red, -0.296, 0.147, 0.078, 0.165, 0.084, 0.072, 0.1);
      bloom(s, -0.221, 0.166, 0.148, 0.07);
      s("ball", ink, 0.079, -0.093, 0.211, 0.016, 0.016, 0.015);
    } else if (student) {
      for (let i = -2; i <= 2; i++)
        s("tip", hair, i * 0.079, 0.23 - 0.018 * Math.abs(i), 0.103, 0.193, 0.233, 0.219, -0.58 + i * 0.12, 0.22);
      s("ring", 0xff5e21, 0, 0.068, 0, 0.58, 0.55, 0.35);
      for (const side of [-1, 1]) s("tube", 0xff6d24, side * 0.25, 0, 0.01, 0.157, 0.075, 0.157, Math.PI / 2);
    } else if (driver) {
      s("ball", red, 0, 0.189, -0.011, 0.548, 0.293, 0.523);
      s("round", red, 0, 0.144, 0.205, 0.481, 0.046, 0.301, 0, -0.04);
      s("box", gold, 0, 0.23, 0.234, 0.152, 0.051, 0.015);
      for (const side of [-1, 1]) s("ball", hair, 0.06 * side, -0.089, 0.223, 0.14, 0.056, 0.044, -side * 0.18);
      s("round", hair, 0, -0.204, 0.142, 0.165, 0.058, 0.082);
    } else if (elder) {
      for (let i = -2; i <= 2; i++)
        s("ball", i === -1 ? 0xe9e0e5 : hair, i * 0.091, 0.209 - 0.017 * i * i, 0.105, 0.19, 0.183, 0.174);
      s("ball", hair, 0, 0.088, -0.21, 0.397, 0.403, 0.307);
      bloom(s, 0.21, 0.139, 0.189, 0.057);
    } else if (tourist) {
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9;
        s(
          "ball",
          hair,
          Math.cos(a) * 0.192,
          0.192 + Math.sin(2 * a) * 0.028,
          Math.sin(a) * 0.157,
          0.185,
          0.18,
          0.177,
        );
      }
    } else {
      s("round", hair, 0.04, 0.231, 0.084, 0.422, 0.148, 0.25, 0.17);
      s("round", 0x554364, 0.02, 0.268, 0.208, 0.288, 0.023, 0.014, 0.16);
    }
  });
  sculpt(eyes, key + "eyes", (s) => {
    for (const side of [-1, 1]) {
      const x = side * 0.096;
      s("ball", white, x, 0.016, 0.209, 0.089, 0.043, 0.021);
      s("ball", 0x67412c, x, 0.018, 0.217, 0.035, 0.038, 0.024); s("ball", ink, x, 0.018, 0.232, 0.015, 0.024, 0.008);
      s("ball", 0xffffff, x - 0.010, 0.027, 0.239, 0.009, 0.009, 0.006);
      s("round", ink, x, 0.041, 0.222, 0.098, 0.009, 0.02, 0.10 * side); s("round", new THREE.Color(skin).multiplyScalar(0.72).getHex(), x, -0.008, 0.218, 0.085, 0.007, 0.012, -0.08 * side);
    }
  });

  sculpt(torso, key + (masculineMika ? "body:mika-masculine" : "body"), (s) => {
    s("tube", skin, 0, 0.487, 0, masculineMika ? 0.194 : 0.184, 0.227, 0.176);
    s("tailored", shirt, 0, .216, 0, masculineMika?.563:.519,.476,masculineMika?.337:.318);
    const seam=new THREE.Color(shirt).multiplyScalar(.67).getHex();
    if(student || suit || driver){
      for(const side of [-1,1]){
        s("smooth", seam, side*.168,.106,.104,.183,.012,.021,-side*.23,0,-side*.34);
        s("smooth", seam, side*.150,.182,.122,.126,.009,.014,side*.29,0,-side*.30);
      }
      s("smooth", seam, 0,.407,.133,.173,.037,.035,0,-.1);
    }

    if (!chef && !elder)
      s("round", pants, 0, 0, 0, masculineMika ? 0.416 : 0.408, 0.175, 0.299);
    if (chef) {
      s("skirt", 0xc81b38, 0, -0.114, 0, 0.614, 0.423, 0.487);
      s("tube", gold, 0, -0.282, 0, 0.618, 0.036, 0.49);
      s("round", red, 0, 0.224, 0.147, 0.31, 0.336, 0.097);
      for (const side of [-1, 1]) s("round", red, side * 0.135, 0.374, 0.123, 0.051, 0.217, 0.097, side * -0.11);
      s("tube", gold, 0, 0.089, 0, 0.469, 0.067, 0.384);
      s("round", 0x91173e, 0, -0.102, 0.213, 0.224, 0.151, 0.045);
      bloom(s, 0, -0.096, 0.241, 0.057);
      s("ball", gold, 0, 0.097, -0.194, 0.379, 0.129, 0.099);
    } else if (student) {
      s("round", 0x1763ba, 0, 0.194, -0.201, 0.429, 0.438, 0.231);
      for (const side of [-1, 1]){
        const x=side*(masculineMika?.177:.165);
        const z=masculineMika?.134:.115;
        s("round",0x45586a,x,.325,z,.048,.203,.022,-side*.072);
        s("round",0x45586a,x+side*.009,.204,z-.008,.046,.118,.021,side*.075);
        s("round",0x6e7c81,x-side*.015,.322,z+.012,.006,.186,.006,-side*.072);
      }
      s("round", red, 0, 0.297, masculineMika ? 0.189 : 0.165, 0.069, 0.269, 0.048, -0.12);
    } else if (driver) {
      s("round", white, -0.144, 0.232, 0.13, 0.133, 0.503, 0.091);
      s("box", red, -0.144, 0.025, 0.177, 0.128, 0.035, 0.011);
      s("box", red, 0.061, 0.192, 0.161, 0.249, 0.06, 0.025, 0.23);
    } else if (elder) {
      s("skirt", 0x772357, 0, -0.219, 0, 0.676, 0.649, 0.54);
      for (let i = -3; i <= 3; i++)
        s("ball", white, i * 0.051, 0.32 + i * i * 0.011, 0.167 - Math.abs(i) * 0.011, 0.053, 0.053, 0.053);
      bloom(s, -0.117, 0.188, 0.153, 0.06);
      bloom(s, 0.031, 0.095, 0.146, 0.043);
    } else if (bando) {
      // Warm-cream barong with embroidery and a tiny plain boutonniere;
      // no real party color, name badge or public insignia.
      for (const side of [-1, 1]) {
        s("round", 0xc79b5f, side * 0.051, 0.248, 0.173, 0.016, 0.31, 0.018);
        s("round", white, side * 0.05, 0.428, 0.142, 0.09, 0.103, 0.061, side * 0.38);
      }
      for (let row = 0; row < 4; row++)
        s("ball", white, 0, 0.34 - row * 0.062, 0.177, 0.022, 0.022, 0.018);
      s("round", 0x729c60, -0.126, 0.355, 0.18, 0.026, 0.079, 0.018, 0.23);
      s("ball", 0xf3e1b9, -0.138, 0.392, 0.184, 0.048, 0.044, 0.028);
    } else if (tali) {
      // Chest pouch stays attached to the torso, not the action hand.
      s("round", 0x45316d, 0.12, 0.251, 0.157, 0.062, 0.432, 0.071, -0.36);
      s("round", 0x51347b, 0.0, 0.18, 0.186, 0.239, 0.156, 0.109);
      s("round", 0xc7f4e4, 0.0, 0.218, 0.242, 0.131, 0.024, 0.02);
    } else if (sinta) {
      s("round", 0xf1a8a4, -0.013, 0.385, 0.179, 0.343, 0.096, 0.078, 0.12);
      s("round", 0xda777d, 0.142, 0.254, 0.183, 0.088, 0.241, 0.075, 0.29);
      s("ball", 0xffc9ad, 0.08, 0.386, 0.22, 0.062, 0.057, 0.039);
    } else if (tourist) {
      s("round", white, 0, 0.223, 0.142, 0.144, 0.416, 0.086);
      for (const side of [-1, 1]) bloom(s, side * 0.134, 0.208 + side * 0.085, 0.152, 0.058);
    } else {
      s("round", white, 0, 0.302, 0.152, 0.155, 0.293, 0.044);
      s("round", red, 0, 0.314, 0.187, 0.064, 0.266, 0.035);
      s("box", white, 0.109, 0.165, 0.158, 0.089, 0.117, 0.025);
      s("box", 0x438de5, 0.109, 0.192, 0.173, 0.089, 0.036, 0.011);
    }
  });
  const joints = [-1, 1].map((side) => {
    const hip = group(root, side * (masculineMika ? 0.113 : 0.108), 0.795, 0);
    const knee = group(hip, 0, -0.354, 0);
    const shoulder = group(torso, side * (masculineMika ? 0.276 : 0.245), 0.371, 0);
    const elbow = group(shoulder, 0, -0.289, 0);
    sculpt(hip, key + "thigh", (s) => {
      if (chef || elder) s("tube", skin, 0, -0.246, 0, 0.134, 0.221, 0.134);
      else s("taper", pants, 0, -0.162, 0, 0.192, 0.405, 0.21);
    });
    sculpt(knee, key + "shin", (s) => {
      const calf = chef || driver || tourist || elder ? skin : pants;
      s("ball", calf, 0, 0, 0, 0.141, 0.133, 0.145);
      s("taper", calf, 0, -0.166, 0, 0.148, 0.346, 0.155);
      s("round", chef ? red : student ? white : ink, 0, -0.36, 0.047, 0.176, 0.141, 0.281);
      s("round", chef ? gold : student ? red : 0x523448, 0, -0.422, 0.047, 0.181, 0.036, 0.286);
    });
    sculpt(shoulder, key + "sleeve", (s) => {
      s("sleeve", shirt, 0, -.102, 0, chef?.201:.179,.352,chef?.188:.168,side*.04);
      // Small pressed folds give the shared sleeve a tailored silhouette.
      const fold = new THREE.Color(shirt).multiplyScalar(.88).getHex();
      s("round", fold, -.01, -.06, chef ? .09 : .08, .09, .01, .01, -.22);
      s("round", fold, .008, -.20, chef ? .08 : .07, .08, .008, .01, .18);

      s("tube", chef?gold:new THREE.Color(shirt).multiplyScalar(.83).getHex(),0,-.253,0,.145,.026,.144);
    });
    const forearmShell = (s: Stamp) => {
      s("ball", skin, 0, 0, 0, 0.123, 0.122, 0.122);
      s("taper", skin, 0, -0.126, 0, 0.123, 0.252, 0.123);
      if (chef || tourist) s("tube", gold, 0, -0.192, 0, 0.119, 0.035, 0.12);
    };
    const relaxedHand = sculpt(elbow, key + "hand:" + side, (s) => {
      forearmShell(s);
      s("round", skin, 0, -0.28, 0, 0.112, 0.11, 0.115); for (let i = 0; i < 4; i++) s("round", skin, (i - 1.5) * 0.027, -0.347, 0.015, 0.025, 0.072, 0.048);
      s("round", skin, -side * 0.062, -0.288, 0.035, 0.036, 0.085, 0.055, side * 0.32);
    });
    let pointHand: THREE.Object3D | undefined;
    let indexFinger: Part | undefined;
    function showPointHand(weight: number) {
      const show = weight >= 0.49;
      if (show && !pointHand) {
        pointHand = sculpt(elbow, key + "point-palm:" + side, (s) => {
          forearmShell(s);
          s("round", skin, side * 0.013, -0.281, 0, 0.133, 0.125, 0.125);
          // Fold the other fingers into the palm; the separate index points along -Y.
          for (let i = 0; i < 3; i++) {
            s("ball", skin, side * (0.022 + i * 0.023), -0.304 + i * 0.006, 0.027,
              0.034, 0.088, 0.074, side * 0.19);
          }
          s("ball", skin, -side * 0.05, -0.272, 0.038, 0.056, 0.095, 0.063, side * 0.34);
        });
        pointHand.name = "customer-point-palm";
        indexFinger = group(elbow, 0, -0.32, 0);
        indexFinger.name = "customer-point-index";
        sculpt(indexFinger, key + "point-index", (s) => {
          s("round", skin, 0, -0.067, 0, 0.049, 0.149, 0.051);
          s("ball", skin, 0, -0.139, 0, 0.047, 0.054, 0.049);
        });
      }
      relaxedHand.visible = !show;
      if (pointHand) pointHand.visible = show;
      if (indexFinger) {
        indexFinger.visible = show;
        indexFinger.scale.y = THREE.MathUtils.lerp(0.12, 1, THREE.MathUtils.smoothstep(weight, 0.49, 1));
      }
    }
    return { side, hip, knee, shoulder, elbow, showPointHand,
      pointBaseShoulder: shoulder.quaternion.clone(), pointBaseElbow: elbow.quaternion.clone() };
  });
  const { shoulder: arm, elbow: forearm } = joints[0];
  const note = pesoNote(forearm);
  const neutralHead = new THREE.Euler();
  const neutralArm = new THREE.Euler();
  const neutralForearm = new THREE.Euler();
  let clock = 0;
  let pointJoint: (typeof joints)[number] | undefined;
  const pointHead = new THREE.Euler();
  const aim = new THREE.Vector3(), direction = new THREE.Vector3();
  const bend = new THREE.Vector3(), elbowPosition = new THREE.Vector3();
  const shoulderGoal = new THREE.Quaternion(), elbowGoal = new THREE.Quaternion();
  const inverse = new THREE.Quaternion();
  function clearOrderPoint() {
    if (!pointJoint) return;
    pointJoint.shoulder.quaternion.copy(pointJoint.pointBaseShoulder);
    pointJoint.elbow.quaternion.copy(pointJoint.pointBaseElbow);
    pointJoint.showPointHand(0);
    head.rotation.copy(pointHead);
    pointJoint = undefined;
  }
  const gripJoint = joints[1]; // the other arm can still present the peso note
  const gripLocal = new THREE.Vector3(0,-0.285,0);
  const gripTarget = new THREE.Vector3(), gripRay = new THREE.Vector3();
  const gripPole = new THREE.Vector3(), gripHinge = new THREE.Vector3();
  const gripShoulder = new THREE.Quaternion(), gripForearm = new THREE.Quaternion();
  let gripping = false;
  function clearSelfServeGrip() {
    if (!gripping) return;
    gripJoint.shoulder.quaternion.copy(gripJoint.pointBaseShoulder);
    gripJoint.elbow.quaternion.copy(gripJoint.pointBaseElbow);
    gripping = false;
  }
  function setSelfServeGrip(world: THREE.Vector3, amount = 1) {
    clearOrderPoint();
    clearSelfServeGrip();
    if (!(amount > 0) || !Number.isFinite(world.x + world.y + world.z)) return false;
    const handWeight = THREE.MathUtils.clamp(amount,0,1);
    const { shoulder,elbow } = gripJoint;
    torso.worldToLocal(gripTarget.copy(world));
    gripRay.subVectors(gripTarget,shoulder.position);
    const wanted = gripRay.length(), upper = elbow.position.length(), lower = -gripLocal.y;
    if (wanted < 0.02 || wanted > upper+lower+0.018) return false;
    const reach = Math.min(wanted,upper+lower-0.001);
    gripRay.multiplyScalar(1/wanted);
    // Forward two-link articulation with a down/out elbow pole, not a moving prop overlay.
    const along = (upper*upper-lower*lower+reach*reach)/(2*reach);
    const outward = Math.sqrt(Math.max(0,upper*upper-along*along));
    gripPole.set(0.48,-0.84,-0.34).addScaledVector(gripRay,
      -(0.48*gripRay.x-0.84*gripRay.y-0.34*gripRay.z));
    if (gripPole.lengthSq()<1e-6) gripPole.set(1,0,0).addScaledVector(gripRay,-gripRay.x);
    gripPole.normalize();
    gripHinge.copy(gripRay).multiplyScalar(along).addScaledVector(gripPole,outward).normalize();
    gripShoulder.setFromUnitVectors(pointDown,gripHinge);
    shoulder.quaternion.slerp(gripShoulder,handWeight);
    gripHinge.copy(elbow.position).applyQuaternion(shoulder.quaternion);
    gripHinge.multiplyScalar(-1).addScaledVector(gripRay,reach).normalize()
      .applyQuaternion(inverse.copy(shoulder.quaternion).invert());
    gripForearm.setFromUnitVectors(pointDown,gripHinge);
    elbow.quaternion.slerp(gripForearm,handWeight);
    gripping = true;
    return true;
  }
  function readSelfServeGrip(out: THREE.Vector3) {
    return gripJoint.elbow.localToWorld(out.copy(gripLocal));
  }
  function setOrderPoint(target: THREE.Vector3 | null, elapsed: number, reduced = false) {
    clearSelfServeGrip();
    clearOrderPoint();
    const weight = pointWeight(elapsed, reduced);
    if (!target || weight <= 0 || note.visible ||
      !Number.isFinite(target.x) || !Number.isFinite(target.y) || !Number.isFinite(target.z)) return false;
    torso.worldToLocal(aim.copy(target));
    // The queue/service controls facing. Do not torque a guest around to a target behind them.
    if (aim.z < -0.07) return false;
    const joint = aim.x > 0.08 ? joints[1] : joints[0];
    direction.subVectors(aim, joint.shoulder.position);
    if (direction.lengthSq() < 0.09) return false;
    direction.normalize();
    // A small outward, downwards elbow bend gives the shoulder silhouette a
    // clear break while the forearm/index still align with the exact tray.
    bend.set(joint.side * 0.37, -1, 0.02);
    bend.addScaledVector(direction, -bend.dot(direction)).normalize();
    direction.addScaledVector(bend, 0.46).normalize();
    shoulderGoal.setFromUnitVectors(pointDown, direction);
    joint.shoulder.quaternion.slerp(shoulderGoal, weight);
    elbowPosition.copy(joint.elbow.position).applyQuaternion(joint.shoulder.quaternion)
      .add(joint.shoulder.position);
    direction.subVectors(aim, elbowPosition).normalize()
      .applyQuaternion(inverse.copy(joint.shoulder.quaternion).invert());
    elbowGoal.setFromUnitVectors(pointDown, direction);
    joint.elbow.quaternion.slerp(elbowGoal, weight);
    joint.showPointHand(weight);
    pointHead.copy(head.rotation);
    head.rotation.x += 0.14 * weight;
    head.rotation.y += THREE.MathUtils.clamp(Math.atan2(aim.x, Math.max(0.30, aim.z)), -0.60, 0.60) * weight;
    pointJoint = joint;
    return true;
  }
  function animate(time: number, speed: number, action: Action) {
    clearSelfServeGrip();
    clearOrderPoint();
    clock = time;
    const pace = THREE.MathUtils.clamp(speed, 0, 1);
    const beat = time * 12;
    const swing = Math.sin(beat) * pace;
    const cheer = action === "cheer";
    const carry = action === "carry";
    const cook = action === "cook";
    const bounce = cheer ? 0.087 * Math.abs(Math.sin(time * 7)) : 0;
    const breath = 0.008 * Math.sin(time * 3);
    torso.position.y = 0.81 + bounce + breath + 0.028 * Math.abs(swing);
    torso.rotation.y = carry ? 0 : swing * 0.123;
    torso.rotation.x = cook ? 0.132 : 0.053 * pace;
    head.rotation.x = -0.248 + Math.cos(time * 3) * 0.032 + (cook ? 0.36 : 0);
    head.rotation.y = 0.08 * Math.sin(time * 2) - torso.rotation.y * 0.71;
    head.rotation.z = cheer ? 0.147 * Math.sin(time * 7) : 0.037 * Math.cos(time * 3.2);
    eyes.scale.y = 1 - 0.94 * Math.pow(Math.max(0, Math.sin(time * 2.11)), 120);
    for (const joint of joints) {
      const { side, hip, knee, shoulder, elbow } = joint;
      const reach = side * swing;
      const flex = Math.max(0, Math.cos(beat) * side) * pace;
      hip.position.y = 0.795 + bounce - 0.026 * Math.abs(swing);
      const stride = elder ? 0.18 : chef ? 0.31 : 0.56;
      hip.rotation.x = -reach * stride - 0.26 * flex;
      hip.rotation.z = 0.066 * side;
      knee.rotation.x = flex * (elder ? 0.43 : 0.79) + Math.max(0, -reach) * stride * 0.43;
      shoulder.rotation.z = side * (cheer ? 2.52 + 0.16 * Math.sin(time * 9) : carry ? 0.11 : 0.185);
      shoulder.rotation.y = 0;
      shoulder.rotation.x = carry
        ? -0.66
        : cheer
          ? -0.33
          : cook
            ? -0.72 + side * 0.32 * Math.cos(time * 11)
            : reach * 0.52 - 0.05;
      elbow.rotation.x = carry
        ? -1.08
        : cheer
          ? -0.44
          : cook
            ? -1.08 + 0.3 * Math.cos(time * 11)
            : -0.23 - 0.35 * Math.max(0, -reach);
      elbow.rotation.y = elbow.rotation.z = 0;
      joint.pointBaseShoulder.copy(shoulder.quaternion);
      joint.pointBaseElbow.copy(elbow.quaternion);
    }
    neutralHead.copy(head.rotation);
    neutralArm.copy(arm.rotation);
    neutralForearm.copy(forearm.rotation);
  }

  function setMood(anger: number, paying: boolean) {
    if (paying) clearOrderPoint();
    const t = paying ? 0 : THREE.MathUtils.clamp(anger, 0, 1);
    face.material = flush[Math.round(t * (flush.length - 1))];
    smile.visible = t < 0.5;
    frown.visible = !smile.visible;
    for (const { brow, side } of brows) {
      brow.rotation.z = side * THREE.MathUtils.lerp(elder ? -0.12 : 0.16, 0.61, t);
      brow.position.z = 0.214 + t * 0.052;
      brow.scale.set(1 + t * 0.23, 1 + t * 0.47, 1);
    }
    head.rotation.copy(neutralHead);
    head.rotation.y += Math.sin(clock * 18) * t * t * 0.24;
    head.rotation.z += Math.sin(clock * 23) * t * t * 0.07;
    note.visible = paying;
    if (paying) {
      arm.rotation.set(-1.5, -0.1, -0.12);
      forearm.rotation.set(-0.44 + 0.052 * Math.sin(clock * 6), 0, 0);
    } else {
      arm.rotation.copy(neutralArm);
      forearm.rotation.copy(neutralForearm);
    }
  }
  animate(0, 0, "idle");
  setMood(0, false);
  return { root, animate, setMood, setOrderPoint, setSelfServeGrip, readSelfServeGrip };
}

// The stall is viewed from close range. Keep the vendor's jewellery, fingers,
// facial features and hair rolled into the same rigid parts as her clothes.
function createVendor() {
  const root = new THREE.Group();
  root.name = "vendor";
  const skin = 0xc8784f,
    light = 0xd88d62,
    lip = 0x933341,
    hair = 0x251a22,
    magenta = 0xe52684,
    dark = 0x991452,
    teal = 0x076568;
  const body = group(root, 0, 0.87);
  const head = group(body, 0, 0.718, 0.015);
  const lids = group(head);
  sculpt(head, "vendor:face", (s) => {
    s("smooth", skin, 0, 0.004, 0, 0.358, 0.418, 0.34);
    s("smooth", skin, 0, -0.078, 0.024, 0.307, 0.281, 0.292);
    s("smooth", skin, 0, -0.158, 0.059, 0.181, 0.119, 0.16);
    s("smooth", skin, 0, -0.024, 0.161, 0.044, 0.115, 0.047);
    s("smooth", light, 0, -0.056, 0.179, 0.061, 0.046, 0.044);
    for (const side of [-1, 1]) {
      s("ball", skin, 0.023 * side, -0.063, 0.175, 0.033, 0.028, 0.028);
      s("ball", 0x814339, 0.018 * side, -0.07, 0.187, 0.013, 0.008, 0.008);
      s("smooth", skin, 0.17 * side, -0.026, -0.006, 0.061, 0.105, 0.063, side * -0.12);
      s("ball", 0xab523e, 0.18 * side, -0.026, 0.015, 0.027, 0.058, 0.018);
      s("ring", gold, 0.18 * side, -0.106, 0.018, 0.059, 0.088, 0.069, 0, 0, 0.31 * side);
      s("ball", 0xffe696, 0.179 * side, -0.066, 0.021, 0.026, 0.026, 0.022);
      s("smooth", 0xc06a4e, 0.105 * side, -0.059, 0.132, 0.062, 0.019, 0.009, 0.17 * side, 0, 0.66 * side);
      s("smooth", hair, 0.066 * side, 0.055, 0.16, 0.08, 0.017, 0.014, 0.05 * side, 0, 0.39 * side);
      s("smooth", hair, 0.111 * side, 0.049, 0.131, 0.044, 0.011, 0.011, -0.25 * side, 0, 0.76 * side);
      s("smooth", lip, 0.031 * side, -0.107, 0.164, 0.068, 0.018, 0.013, 0.18 * side, 0, 0.29 * side);
      s("smooth", 0x6e2832, 0.033 * side, -0.113, 0.166, 0.067, 0.007, 0.011, 0.25 * side, 0, 0.29 * side);
    }
    s("smooth", 0xd35c54, 0, -0.121, 0.163, 0.081, 0.022, 0.016);
    s("ball", 0x562d2a, 0.069, -0.085, 0.149, 0.009, 0.009, 0.009);
    s("smooth", hair, 0, 0.064, -0.046, 0.392, 0.384, 0.37);
    s("smooth", hair, -0.05, 0.199, -0.114, 0.216, 0.203, 0.209);
    s("ring", teal, -0.048, 0.188, -0.096, 0.22, 0.203, 0.145, 0, 1.21);
    for (let i = 0; i < 5; i++) {
      const a = i * 0.65;
      s(
        "smooth",
        i === 2 ? 0x49303a : 0x301e2a,
        -0.05 + Math.cos(a) * 0.055,
        0.203 + Math.sin(a) * 0.045,
        -0.112,
        0.097,
        0.096,
        0.172,
        a,
      );
    }
    for (const side of [-1, 1]) {
      // Sculpted swept locks with an off-centre part and loose side strands.
      s("smooth", hair, side * 0.078, 0.14, 0.073, 0.228, 0.13, 0.133, side * -0.52);
      s("smooth", 0x432835, side * 0.094, 0.16, 0.116, 0.137, 0.022, 0.018, side * -0.51);
      s("smooth", hair, side * 0.166, 0.071, 0.062, 0.051, 0.181, 0.073, side * 0.22);
      s("smooth", hair, side * 0.157, -0.002, 0.062, 0.016, 0.117, 0.022, side * 0.1);
    }
    s("smooth", hair, -0.043, 0.135, 0.128, 0.201, 0.079, 0.065, 0.33);
    s("smooth", 0x593441, -0.049, 0.145, 0.158, 0.131, 0.014, 0.012, 0.33);
  });
  sculpt(lids, "vendor:eyes", (s) => {
    for (const side of [-1, 1]) {
      const x = 0.074 * side;
      s("smooth", white, x, 0.001, 0.153, 0.089, 0.046, 0.021, side * 0.09, 0, side * 0.46);
      s("smooth", 0x583122, x, 0.002, 0.163, 0.04, 0.043, 0.014, 0, 0, side * 0.46);
      s("smooth", ink, x, 0.004, 0.169, 0.025, 0.031, 0.009, 0, 0, side * 0.46);
      s("ball", 0xffffff, x - 0.006, 0.01, 0.175, 0.01, 0.01, 0.006);
      s("smooth", ink, x, 0.02, 0.159, 0.089, 0.013, 0.014, side * 0.07, 0, side * 0.46);
      s("smooth", ink, 0.113 * side, 0.018, 0.136, 0.039, 0.01, 0.012, side * 0.48, 0, side * 0.63);
    }
  });
  sculpt(body, "vendor:tee", (s) => {
    s("tube", skin, 0, 0.497, 0, 0.162, 0.227, 0.161);
    s("round", magenta, 0, 0.36, 0, 0.493, 0.216, 0.276);
    s("smooth", magenta, 0, 0.264, 0.011, 0.484, 0.389, 0.356);
    s("skirt", magenta, 0, 0.098, 0, 0.528, 0.323, 0.347);
    s("smooth", magenta, 0, -0.054, 0, 0.522, 0.091, 0.343);
    s("ring", dark, 0, 0.46, 0, 0.266, 0.227, 0.183, 0, Math.PI / 2);
    s("smooth", skin, 0, 0.462, 0, 0.209, 0.037, 0.177);
    s("round", teal, 0.009, 0.221, 0.193, 0.059, 0.678, 0.033, -0.67);
    s("round", teal, 0.19, 0.458, 0.084, 0.059, 0.277, 0.033, -0.09, 0.99);
    s("round", teal, -0.01, 0.219, -0.18, 0.059, 0.663, 0.033, -0.67);
    s("round", 0x103e47, -0.21, 0.025, 0.13, 0.232, 0.207, 0.118, -0.19);
    s("round", teal, -0.211, 0.058, 0.175, 0.218, 0.105, 0.044, -0.19);
    s("round", gold, -0.203, 0.033, 0.2, 0.032, 0.024, 0.008, -0.19);
    s("box", gold, 0.094, 0.333, 0.213, 0.065, 0.036, 0.011, -0.67);
    s("box", teal, 0.094, 0.333, 0.22, 0.048, 0.016, 0.005, -0.67);
    bloom(s, -0.115, 0.331, 0.154, 0.038);
    s("round", 0x25243b, 0, -0.102, 0, 0.465, 0.211, 0.288);
  });
  const limbs = [-1, 1].map((side) => {
    const hip = group(root, side * 0.113, 0.78, 0);
    const shoulder = group(body, side * 0.232, 0.413, 0);
    const elbow = group(shoulder, 0, -0.305, 0);
    const hand = group(elbow, 0, -0.288, 0);
    sculpt(hip, "vendor:leg", (s) => {
      s("taper", 0x25243b, 0, -0.315, 0, 0.214, 0.699, 0.237);
      s("tube", skin, 0, -0.666, 0, 0.117, 0.163, 0.12);
      s("round", ink, 0, -0.726, 0.031, 0.165, 0.103, 0.247);
    });
    sculpt(shoulder, "vendor:arm", (s) => {
      s("smooth", magenta, 0, -0.069, 0, 0.201, 0.278, 0.224);
      s("skirt", magenta, 0, -0.119, 0, 0.183, 0.162, 0.207);
      s("tube", dark, 0, -0.196, 0, 0.187, 0.022, 0.21);
      s("taper", skin, 0, -0.237, 0, 0.148, 0.156, 0.147);
    });
    sculpt(elbow, "vendor:forearm", (s) => {
      s("smooth", skin, 0, 0, 0, 0.117, 0.123, 0.114);
      s("taper", skin, 0, -0.138, 0, 0.118, 0.279, 0.113);
      s("smooth", skin, 0, -0.087, 0, 0.122, 0.207, 0.117);
      if (side === 1) s("tube", gold, 0, -0.225, 0, 0.106, 0.023, 0.11);
    });
    sculpt(hand, "vendor:palm" + side, (s) => {
      s("smooth", skin, 0, -0.023, 0, 0.088, 0.137, 0.113);
      s("smooth", light, -side * 0.038, -0.031, 0.035, 0.041, 0.092, 0.042, -0.35 * side);
      for (let i = 0; i < 4; i++)
        s("smooth", skin, side * 0.019, -0.072 + 0.005 * i, 0.035 - i * 0.025, 0.044, 0.083, 0.026, side * 0.5);
    });
    return { hip, shoulder, elbow, hand, side };
  });
  const hinge = group(limbs[0].hand, 0.008, 0.06, 0.031);
  const jaws = [-1, 1].map((side) => {
    const jaw = group(hinge);
    sculpt(jaw, "vendor:tongs", (s) => {
      s("round", 0xb5c7da, 0, 0, 0.212, 0.019, 0.034, 0.43);
      s("round", ink, 0, 0, 0.116, 0.025, 0.044, 0.174);
      s("round", 0xe1eaf3, 0, 0, 0.421, 0.024, 0.075, 0.086);
      for (let i = 0; i < 3; i++) s("ball", 0xbfccdc, 0, i * 0.022 - 0.022, 0.463, 0.023, 0.027, 0.025);
    });
    return { jaw, side };
  });
  function animate(time: number, speed: number, action: Action) {
    const cook = action === "cook";
    const beat = Math.sin(time * 4.6);
    body.rotation.x = cook ? 0.073 : 0;
    body.position.y = 0.87 + 0.004 * Math.sin(time * 3.7);
    head.rotation.x = cook ? 0.086 + 0.036 * beat : -0.104;
    head.rotation.y = cook ? -0.184 + 0.12 * beat : 0.11 * Math.sin(time * 1.8);
    head.rotation.z = 0.043 * Math.cos(time * 1.95);
    lids.scale.y = 1 - 0.96 * Math.pow(Math.max(0, Math.sin(time * 1.86)), 120);
    for (const { side, hip, shoulder, elbow } of limbs) {
      const active = side === -1;
      hip.rotation.x = side * Math.sin(time * 9) * Math.min(speed, 1) * 0.36;
      hip.rotation.z = side * 0.065;
      shoulder.rotation.z = side * (active ? 0.114 : 0.28);
      shoulder.rotation.x = active ? -0.62 - 0.092 * beat : -0.21;
      shoulder.rotation.y = active ? 0.137 + 0.21 * Math.cos(time * 2.3) : -0.38;
      elbow.rotation.x = active ? -1.205 - 0.07 * beat : action === "cheer" ? -2.46 : -1.09;
      elbow.rotation.z = active ? 0.08 : -0.38;
    }
    hinge.rotation.x = cook ? 1.99 + 0.074 * beat : 1.91;
    for (const { jaw, side } of jaws)
      jaw.rotation.y = side * (cook ? 0.087 + 0.054 * Math.cos(time * 4.6) : 0.074);
  }
  animate(0, 0, "idle");
  // The vendor neither waits in line nor pays for orders.
  return { root, animate, setMood(_anger: number, _paying: boolean) {},
    setOrderPoint(_target: THREE.Vector3 | null, _elapsed: number, _reduced = false) { return false; },
    setSelfServeGrip(_target: THREE.Vector3, _amount = 1) { return false; },
    readSelfServeGrip(out: THREE.Vector3) { return root.getWorldPosition(out); } };
}
