import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type KikiamLook = "ready" | "golden";

const TAU = Math.PI * 2;
const SPANS = 7;
const SIDES = 16;
const food = new T.MeshStandardMaterial({vertexColors: true, roughness: .54});
const steel = new T.MeshStandardMaterial({vertexColors: true, roughness: .33, metalness: .28});
// The worn bed reflects softly so warm Kikiam reads on the vendor camera.
const trayBed = new T.MeshStandardMaterial({vertexColors:true, roughness:.65, metalness:.08});
const bamboo = new T.MeshStandardMaterial({vertexColors: true, roughness: .76});
const palette = {
  ready: [0x906541, 0xc39b69, 0xe2bc85, 0xd5a66d, 0xa57747],
  golden: [0x74310f, 0xbd671f, 0xf4aa48, 0xde9a56, 0x9a5224],
} as const;
let trayTemplate: T.Group | undefined;
let portionTemplate: T.Group | undefined;

function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function slice(rng: () => number, look: KikiamLook) {
  const length = .192 + rng() * .04;
  const wide = .067 + rng() * .015, thick = .041 + rng() * .008;
  const wave = rng() * TAU, bias = rng() * .2;
  const xCut = (rng() - .5) * .66;
  const pos: number[] = [], rgb: number[] = [], indices: number[] = [];
  const [dark, toast, honey, filling, fleck] = palette[look].map(v => new T.Color(v));
  const tint = new T.Color();
  const squash = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), .86);

  function vertex(x: number, y: number, z: number, color: T.Color) {
    pos.push(x, y, z); rgb.push(color.r, color.g, color.b);
  }

  function outline(t: number, j: number) {
    const a = j * TAU / SIDES;
    const shoulders = .91 + .115 * Math.sin(Math.PI * t);
    const wrinkle = 1 + .045 * Math.sin(7 * a + wave + 4 * t) + .05 * Math.sin(27 * t + a * 3);
    const x = squash(Math.cos(a)) * wide * shoulders * wrinkle + .007 * Math.sin(t * Math.PI + wave);
    const y = squash(Math.sin(a)) * thick * shoulders * wrinkle + .004 * Math.sin(t * 7 + wave);
    return [x, y, length * (t - .5) + x * xCut + .009 * Math.sin(a * 2 + wave) * (2 * t - 1)];
  }

  for (let i = 0; i <= SPANS; i++) {
    const t = i / SPANS;
    for (let j = 0; j < SIDES; j++) {
      const a = j * TAU / SIDES, [x, y, z] = outline(t, j);
      const crust = .48 + .3 * Math.sin(3 * a + 17 * t + wave) + .12 * Math.sin(6 * a - 11 * t);
      tint.copy(dark).lerp(toast, T.MathUtils.clamp(crust + .36, 0, 1))
        .lerp(honey, T.MathUtils.clamp(.15 + y * 7 + (rng() - .2) * .33 - bias, .03, .73));
      vertex(x, y, z, tint);
      if (i < SPANS) {
        const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES;
        indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    }
  }

  // Two separate cut faces with a toasted wrapper ring and mottled filling.
  for (const end of [0,1]) {
    const start = pos.length / 3;
    const face = end ? 1 : -1;
    const a = outline(end, 0), b = outline(end, SIDES / 2);
    const cx = (a[0] + b[0]) * .5, cy = (a[1] + b[1]) * .5;
    for (const ratio of [1,.78,.38]) {
      for (let j = 0; j < SIDES; j++) {
        const [x,y,z] = outline(end, j);
        const ring = ratio === 1;
        tint.copy(ring ? toast : filling).lerp(ring ? honey : fleck,
          ring ? .18 + rng() * .38 : rng() * rng() * .54);
        const zx = length * (end - .5) + cx * xCut;
        vertex(T.MathUtils.lerp(cx,x,ratio), T.MathUtils.lerp(cy,y,ratio),
          T.MathUtils.lerp(zx,z,ratio) + (ring ? 0 : face * .002), tint);
      }
    }
    const center = pos.length / 3;
    vertex(cx, cy, length * (end - .5) + cx * xCut + face * .005, filling);
    function triangle(a: number, b: number, c: number) {
      indices.push(a, end ? b : c, end ? c : b);
    }
    for (let j = 0; j < SIDES; j++) {
      const k = (j + 1) % SIDES;
      for (let ring = 0; ring < 2; ring++) {
        const outer = start + ring * SIDES, inner = outer + SIDES;
        triangle(outer + j, outer + k, inner + j);
        triangle(outer + k, inner + k, inner + j);
      }
      triangle(start + SIDES * 2 + j, start + SIDES * 2 + k, center);
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function paint(g: T.BufferGeometry, hex: number) {
  const tint = new T.Color(hex), p = g.getAttribute("position");
  const rgb = new Float32Array(p.count * 3);
  const c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    c.copy(tint).multiplyScalar(.94 + .06 * Math.sin(p.getX(i) * 14 + p.getZ(i) * 23));
    c.toArray(rgb, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(rgb, 3));
  return g;
}

function batch(pieces: T.BufferGeometry[], material: T.Material|T.Material[], name: string) {
  const indexed = pieces[0].index !== null;
  const mixed = pieces.some(g => (g.index !== null) !== indexed);
  const packed = mixed ? pieces.map(g => g.index === null ? g : g.toNonIndexed()) : pieces;
  const geometry = mergeGeometries(packed);
  pieces.forEach((part,i) => { if (packed[i] !== part) packed[i].dispose(); part.dispose(); });
  if (!geometry) throw new Error("Could not combine Kikiam mesh: " + name);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function buildTray() {
  const group = new T.Group();
  group.name = "Kikiam tray";
  const bar = (w: number,h: number,d: number,r: number,x: number,y: number,z: number,color: number) =>
    paint(new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z),color);
  const pan = [
    bar(1.425,.095,.934,.04,0,.065,0,0x98a7b6),
    bar(1.365,.016,.869,.008,0,.114,0,0x676c70),
    ...[-1,1].flatMap(side => [
      bar(1.376,.048,.064,.02,0,.133,side*.425,0xe2edf3),
      bar(.061,.045,.825,.02,side*.68,.131,0,0xc3d0db),
    ]),
  ];
  // Keep one first-child pan for the counted-stock tray; only the bed gets a new finish.
  const span=(part:T.BufferGeometry)=>part.index?.count??part.getAttribute("position").count;
  const floorStart=span(pan[0]), floorCount=span(pan[1]);
  const end=pan.reduce((sum,part)=>sum+span(part),0);
  const shell=batch(pan,[steel,trayBed],"Rolled steel pan");
  shell.geometry.clearGroups();
  shell.geometry.addGroup(0,floorStart,0);
  shell.geometry.addGroup(floorStart,floorCount,1);
  shell.geometry.addGroup(floorStart+floorCount,end-floorStart-floorCount,0);
  group.add(shell);

  const rng = random(38107);
  const pieces: T.BufferGeometry[] = [];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 6 - row % 2; i++) {
      const count = 6 - row % 2;
      const x = (i - (count - 1) / 2) * .181 + (rng() - .5) * .047;
      const z = (row - 1) * .244 + (rng() - .5) * .042;
      pieces.push(slice(rng, "ready").rotateX((rng() - .5) * .27)
        .rotateY((rng() - .5) * .72).translate(x,.173 + rng() * .012,z));
    }
  }
  for (const [x, z, yaw] of [[-.31,-.08,.83],[-.083,.097,-.54],[.196,-.038,.71]]) {
    pieces.push(slice(rng,"ready").rotateX(.3).rotateY(yaw).translate(x,.24,z));
  }
  group.add(batch(pieces,food,"Sliced Kikiam on tray"));
  return group;
}

function buildPortion() {
  const group = new T.Group();
  group.name = "Kikiam portion";
  const rod = paint(new T.CylinderGeometry(.008,.009,.88,7)
    .rotateX(Math.PI / 2).translate(0,0,.089),0xe2ad61);
  group.add(batch([rod],bamboo,"Bamboo stick"));
  for (const look of ["ready","golden"] as const) {
    const rng = random(6345);
    const pieces = [-.235,0,.235].map((z,i) =>
      slice(rng,look).rotateY([.08,-.11,.15][i]).translate(0,0,z));
    group.add(batch(pieces,food,look));
  }
  return group;
}

/** Independent placement instances; geometry and materials are shared like existing trays. */
export function createKikiamTray(): T.Group {
  return (trayTemplate ??= buildTray()).clone();
}

export function createKikiamPortion(look: KikiamLook = "ready"): T.Group {
  const portion = (portionTemplate ??= buildPortion()).clone();
  setKikiamLook(portion,look);
  return portion;
}

/** Switch at actual cook-stage transitions. Does not read or change game state. */
export function setKikiamLook(portion: T.Group, look: KikiamLook): boolean {
  if (portion.name !== "Kikiam portion" || (look !== "ready" && look !== "golden")) return false;
  const ready = portion.getObjectByName("ready");
  const golden = portion.getObjectByName("golden");
  if (!ready || !golden) return false;
  ready.visible = look === "ready";
  golden.visible = look === "golden";
  return true;
}
