import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Action = "idle" | "cook" | "carry" | "cheer";
type Part = THREE.Group;
type Shape = "smooth" | "round" | "box" | "ball" | "tube" | "taper" | "skirt" | "ring" | "tip";
const ink = 0x21182c;
const white = 0xfff6db;
const gold = 0xffba27;
const red = 0xe6293a;
const shapes = {
  smooth: new THREE.SphereGeometry(0.5, 24, 18),
  round: new RoundedBoxGeometry(1, 1, 1, 1, 0.24),
  box: new THREE.BoxGeometry(),
  ball: new THREE.SphereGeometry(0.5, 12, 9),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  taper: new THREE.CylinderGeometry(0.5, 0.37, 1, 10),
  skirt: new THREE.CylinderGeometry(0.35, 0.5, 1, 14),
  ring: new THREE.TorusGeometry(0.415, 0.085, 6, 16),
  tip: new THREE.ConeGeometry(0.5, 1, 9),
};
const material = new THREE.MeshLambertMaterial({ vertexColors: true });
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
      for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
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

export function createActor(kind: string) {
  if (kind === "vendor") return createVendor();
  const thief = kind === "thief";
  const chef = kind === "nena";
  const student = kind === "estudyante";
  const driver = kind === "jeepney_driver";
  const elder = kind === "tita_lola";
  const tourist = kind === "balikbayan";
  const suit = kind === "office_worker";
  const skin = driver ? 0xb45f3b : tourist ? 0xcc7842 : student ? 0xf3ac74 : elder ? 0xef9b68 : 0xdb804c;
  const shirt = thief ? 0x291f38 : chef
    ? white
    : student
      ? 0xf5f3e6
      : driver
        ? gold
        : elder
          ? 0xd93372
          : tourist
            ? 0x00a78b
            : 0x344577;
  const pants = chef ? 0x442039 : driver ? 0x324255 : tourist ? 0xe2af63 : 0x17213b;
  const hair = elder ? 0x988da6 : chef ? 0x371e31 : ink;
  const root = new THREE.Group();
  root.name = kind;
  const torso = group(root, 0, 0.81);
  const head = group(torso, 0, 0.69, 0.015);
  const eyes = group(head);
  const key = kind + ":";

  const face = sculpt(head, key + "skin", (s) => {
    s("round", skin, 0, 0, 0, 0.465, 0.457, 0.42);
    s("ball", skin, 0, -0.038, 0.21, 0.069, 0.073, 0.067);
    for (const side of [-1, 1]) s("ball", skin, side * 0.223, -0.005, 0, 0.099, 0.133, 0.102);
  });
  const brows = [-1, 1].map(side => {
    const brow = group(head, side * 0.102, 0.085, 0.214);
    sculpt(brow, key + "brow", s => s("round", hair, 0, 0, 0, 0.117, 0.028, 0.025));
    return { brow, side };
  });
  const smile = sculpt(head, "mouth:happy", s => {
    s("ball", 0x6c1a27, 0, -0.122, 0.207, 0.132, 0.036, 0.023, 0.075);
    s("ball", white, 0, -0.115, 0.215, 0.111, 0.018, 0.013, 0.075);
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
      s("ball", 0xcf593e, side * 0.15, -0.062, 0.19, 0.073, 0.027, 0.018, side * 0.07, 0, side * 0.45);
      if (chef || elder) s("ring", elder ? white : gold, x * 1.07, -0.095, 0.04, 0.086, 0.126, 0.115);
      if (suit || tourist || elder) {
        const y = elder ? -0.018 : 0.02;
        s("ring", tourist ? gold : ink, side * 0.104, y, 0.24, 0.203, 0.163, 0.153);
        if (tourist) {
          s("round", 0x0a3757, side * 0.105, y, 0.236, 0.173, 0.124, 0.031);
          s("box", 0x50e0fa, side * 0.105, y + 0.018, 0.255, 0.094, 0.014, 0.006, 0.39);
        }
      }
    }
    if (suit || tourist || elder) s("box", tourist ? gold : ink, 0, 0.029, 0.24, 0.069, 0.018, 0.018);
    if (thief) {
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
      s("ball", white, x, 0.016, 0.209, 0.105, 0.083, 0.021);
      s("ball", ink, x, 0.018, 0.217, 0.067, 0.082, 0.024);
      s("ball", 0xffffff, x - 0.012, 0.037, 0.23, 0.019, 0.02, 0.008);
      s("round", ink, x, 0.048, 0.222, 0.124, 0.019, 0.02, 0.08 * side);
    }
  });

  sculpt(torso, key + "body", (s) => {
    s("tube", skin, 0, 0.487, 0, 0.184, 0.227, 0.176);
    s("taper", shirt, 0, 0.236, 0, 0.494, 0.418, 0.333);
    s("round", shirt, 0, 0.383, 0, 0.488, 0.16, 0.31);
    if (!chef && !elder) s("round", pants, 0, 0, 0, 0.408, 0.175, 0.299);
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
      for (const side of [-1, 1]) s("round", 0x237ee7, side * 0.165, 0.281, 0.115, 0.064, 0.385, 0.101);
      s("round", red, 0, 0.297, 0.165, 0.069, 0.269, 0.048, -0.12);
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
    const hip = group(root, side * 0.108, 0.795, 0);
    const knee = group(hip, 0, -0.354, 0);
    const shoulder = group(torso, side * 0.245, 0.371, 0);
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
      s("ball", shirt, 0, -0.044, 0, chef ? 0.214 : 0.158, chef ? 0.228 : 0.167, chef ? 0.207 : 0.163);
      s("taper", shirt, 0, -0.145, 0, 0.16, 0.278, 0.166);
      s("tube", chef ? gold : shirt, 0, -0.245, 0, 0.139, 0.044, 0.139);
    });
    sculpt(elbow, key + "hand", (s) => {
      s("ball", skin, 0, 0, 0, 0.123, 0.122, 0.122);
      s("taper", skin, 0, -0.126, 0, 0.123, 0.252, 0.123);
      s("round", skin, 0, -0.283, 0, 0.133, 0.147, 0.144);
      s("ball", skin, 0, -0.257, 0.061, 0.081, 0.105, 0.078);
      if (chef || tourist) s("tube", gold, 0, -0.192, 0, 0.119, 0.035, 0.12);
    });
    return { side, hip, knee, shoulder, elbow };
  });
  const { shoulder: arm, elbow: forearm } = joints[0];
  const note = pesoNote(forearm);
  const neutralHead = new THREE.Euler();
  const neutralArm = new THREE.Euler();
  const neutralForearm = new THREE.Euler();
  let clock = 0;
  function animate(time: number, speed: number, action: Action) {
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
    for (const { side, hip, knee, shoulder, elbow } of joints) {
      const reach = side * swing;
      const flex = Math.max(0, Math.cos(beat) * side) * pace;
      hip.position.y = 0.795 + bounce - 0.026 * Math.abs(swing);
      const stride = elder ? 0.18 : chef ? 0.31 : 0.56;
      hip.rotation.x = -reach * stride - 0.26 * flex;
      hip.rotation.z = 0.066 * side;
      knee.rotation.x = flex * (elder ? 0.43 : 0.79) + Math.max(0, -reach) * stride * 0.43;
      shoulder.rotation.z = side * (cheer ? 2.52 + 0.16 * Math.sin(time * 9) : carry ? 0.11 : 0.185);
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
    }
    neutralHead.copy(head.rotation);
    neutralArm.copy(arm.rotation);
    neutralForearm.copy(forearm.rotation);
  }

  function setMood(anger: number, paying: boolean) {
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
  return { root, animate, setMood };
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
  return { root, animate, setMood(_anger: number, _paying: boolean) {} };
}
