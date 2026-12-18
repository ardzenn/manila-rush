import Phaser from "phaser";
import type { CustomerArchetypeId } from "../types/game";
import { ANIME_INK } from "./animeFood";

export type NenaPose =
  | "idle"
  | "walk_a"
  | "walk_b"
  | "walk_mid_a"
  | "walk_mid_b"
  | "work"
  | "serve_a"
  | "serve_b"
  | "serve"
  | "happy"
  | "flustered";
export type NpcMood = "happy" | "ok" | "stressed" | "angry" | "eating";

const CHAR_W = 192;
const CHAR_H = 224;

const NENA_POSES: NenaPose[] = [
  "idle",
  "walk_a",
  "walk_b",
  "walk_mid_a",
  "walk_mid_b",
  "work",
  "serve_a",
  "serve_b",
  "serve",
  "happy",
  "flustered",
];
const NPC_ARCHETYPES: CustomerArchetypeId[] = [
  "estudyante",
  "jeepney_driver",
  "office_worker",
  "tita_lola",
  "balikbayan",
];
const NPC_MOODS: NpcMood[] = ["happy", "ok", "stressed", "angry", "eating"];

export function nenaTextureKey(pose: NenaPose): string {
  return `anime_nena_${pose}`;
}

export function npcTextureKey(archetype: CustomerArchetypeId, mood: NpcMood, stride: Stride = 0): string {
  return `anime_npc_${archetype}_${mood}${stride ? "_" + stride : ""}`;
}

export function registerAnimeCharacterTextures(scene: Phaser.Scene): void {
  for (const pose of NENA_POSES) {
    const key = nenaTextureKey(pose);
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, CHAR_W, CHAR_H);
    if (!tex) continue;
    drawAlingNena(tex.getContext(), CHAR_W, CHAR_H, pose);
    tex.refresh();
  }
  for (const arch of NPC_ARCHETYPES) {
    for (const mood of NPC_MOODS) {
      for (const stride of [0, -1, 1] as const) {
        const key = npcTextureKey(arch, mood, stride);
        if (scene.textures.exists(key)) continue;
        const tex = scene.textures.createCanvas(key, CHAR_W, CHAR_H);
        if (!tex) continue;
        drawNpcCustomer(tex.getContext(), CHAR_W, CHAR_H, arch, mood, stride);
        tex.refresh();
      }
    }
  }
}

const charUrlCache = new Map<string, string>();

export function renderNenaDataUrl(pose: NenaPose = "idle"): string {
  const key = `nena:${pose}`;
  const hit = charUrlCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = CHAR_W * 3;
  canvas.height = CHAR_H * 3;
  const ctx = canvas.getContext("2d");
  ctx?.scale(3, 3);
  if (ctx) drawAlingNena(ctx, CHAR_W, CHAR_H, pose);
  const url = canvas.toDataURL("image/png");
  charUrlCache.set(key, url);
  return url;
}

export function renderNpcDataUrl(archetype: CustomerArchetypeId, mood: NpcMood = "happy"): string {
  const key = `npc:${archetype}:${mood}`;
  const hit = charUrlCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = CHAR_W;
  canvas.height = CHAR_H;
  const ctx = canvas.getContext("2d");
  if (ctx) drawNpcCustomer(ctx, CHAR_W, CHAR_H, archetype, mood);
  const url = canvas.toDataURL("image/png");
  charUrlCache.set(key, url);
  return url;
}

type Cast = CustomerArchetypeId | "nena";

type Stride = -1 | 0 | 1;
// Keep large interlocking shadow shapes legible at queue scale.
function paint(ctx: CanvasRenderingContext2D, d: string, color: string, width = 0): void {
  const p = new Path2D(d);
  ctx.fillStyle = color;
  ctx.fill(p);
  if (width) {
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = width;
    ctx.stroke(p);
  }
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  paint(
    ctx,
    "M0 -8 C6 -14 12 -6 8 -2 C16 1 11 11 5 8 C4 15 -6 13 -6 7 C-14 9 -15 -1 -8 -3 C-11 -10 -3 -13 0 -8Z",
    "#fff9dd",
    2,
  );
  paint(ctx, "M-4 0 Q0 -8 4 0 Q0 8 -4 0", "#ffaf15");
  ctx.restore();
}

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
const colors = {
  nena: ["#df8957", "#9a4232", "#fff0bf", "#cb4642", "#341e32"],
  estudyante: ["#f3ae79", "#b95e43", "#ffefdc", "#3178aa", "#162648"],
  jeepney_driver: ["#b96542", "#79352a", "#ffc525", "#cb4626", "#302431"],
  office_worker: ["#e69b68", "#ac5441", "#394578", "#222442", "#181932"],
  tita_lola: ["#edab79", "#b55b47", "#ea516c", "#9c285b", "#39304d"],
  balikbayan: ["#c77b4b", "#843728", "#00b18e", "#006375", "#272039"],
};

function drawHead(ctx: Ctx, id: Cast, mood: NpcMood) {
  const [skin, shade] = colors[id];
  const ink = "#24172a";
  const p = (d: string, c: string, w = 0) => paint(ctx, d, c, w);
  const elder = id === "tita_lola";
  const broad = id === "jeepney_driver" || id === "balikbayan";
  ctx.save();
  ctx.translate(0, 40);
  ctx.rotate(mood === "angry" ? 0.09 : mood === "happy" ? -0.09 : -0.03);
  ctx.scale(broad ? 1.12 : 1, 1);
  p("M-15 -3 Q-25 -9 -19 5 L-14 8 M14 -4 Q25 -10 19 4 L14 9", skin, 1.8);
  const face = broad
    ? "M-16 -13 L13 -16 L17 3 L14 16 L8 21 H-3 L-16 11Z"
    : "M-16 -13 L11 -18 L16 -7 L15 7 L6 20 L1 21 L-12 12 L-16 5Z";
  p(face, skin, 2.3);
  p(
    "M-15 -9 L-9 6 L3 19 L-12 11 L-15 5Z M14 -10 L13 5 L7 17 L15 7Z M-14 -1 L8 -7 L14 -2 L11 -15 L-14 -13Z",
    shade,
  );
  p("M4 -1 L3 6 L8 6 L5 8 L1 6Z", shade);
  p("M4 2 L7 5 L4 5Z", "#ffd89e");
  p("M-10 5 L-3 4 L-6 8 L-11 7Z M9 4 H13 L11 7Z", "#dc504477");
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 7.5 + 1.6, 0);
    ctx.scale(side === -1 ? -1 : 0.83, 1);
    if (mood === "angry") ctx.rotate(-0.29);
    if (mood === "stressed") ctx.rotate(0.28);
    if (mood === "eating" || (elder && mood === "happy")) {
      p("M-5 2 Q0 -5 6 1 Q0 -1 -5 4Z", ink);
    } else {
      p("M-5 1 Q-3 -3 5 -1 L2 2 L-3 3Z", "#fff9e9");
      p("M-2 -1 H2 Q2 4 -2 2Z M-5 1 Q-3 -4 7 -2 L4 1 Q1 -2 -5 1Z", ink);
      p("M0 -1 H1 V0 H0Z", "white");
    }
    p("M-5 -4 L1 -7 L6 -5 L1 -5 L-5 -2Z", elder ? "#584358" : ink);
    if (elder || id === "nena") p("M3 4 L7 3 L5 5Z M1 7 L4 13 L1 10Z", shade);
    ctx.restore();
  }
  if (mood === "happy") {
    p("M-5 10 Q2 12 9 9 Q3 20 -5 10Z", "#fffbdf", 1.1);
    p("M0 15 L6 14 L3 16Z", shade);
  } else if (mood === "eating") {
    p("M-5 10 Q2 15 9 10 Q4 18 -5 10Z", ink);
  } else if (mood === "angry" || mood === "stressed") {
    p("M-4 14 L2 10 L9 13 L2 12Z", ink);
  } else {
    p("M-6 10 Q0 14 9 10 Q-1 16 -6 10Z", "#732032");
  }
  switch (id) {
    case "nena":
      p("M-18 -13 C-43 -33 -12 -41 -6 -29 L0 -18Z", ink, 2);
      p("M-24 -22 Q-27 -32 -13 -31 L-21 -27 L-17 -26Z", "#934255");
      p("M-15 10 Q-27 -6 -19 -18 Q-10 -29 5 -22 Q22 -20 17 2 L10 -13 Q8 -6 -6 -7 L0 -11 L-12 -6Z", ink, 2);
      p("M-16 -9 Q-9 -17 5 -17 L-5 -13 L-2 -16Z M9 -17 L15 -13 L15 -8Z", "#995766");
      p("M-20 -5 Q-17 -25 6 -23 L13 -19 Q-10 -20 -19 -3Z", "#ff343d", 1.6);
      p("M-18 -17 L-33 -16 L-24 -12 L-35 -5 L-19 -9Z", "#ef3041", 2);
      flower(ctx, -18, -14, 0.46);
      for (const x of [-17, 17]) {
        ctx.save();
        ctx.translate(x, 6);
        p("M0 0 Q7 12 0 12 Q-7 12 0 0Z", "#ffbe21", 1.3);
        ctx.restore();
      }
      break;
    case "estudyante":
      p(
        "M-16 4 L-24 -10 L-19 -9 L-27 -20 L-15 -17 L-14 -27 L-9 -22 L1 -30 L0 -24 L19 -29 L14 -23 L25 -20 L19 -16 L20 -4 L16 1 L12 -10 L7 -6 L8 -13 L-4 -4 L-1 -12 L-12 -5Z",
        ink,
        2,
      );
      p("M-19 -14 L-10 -17 L-12 -14 L2 -21 L-3 -16 L14 -20 L-2 -13 L0 -17Z", "#545397");
      p("M-18 2 L-12 9 L-16 13 L-23 5 L-23 -5 L-20 -8Z", "#ff6e26", 1.5);
      break;
    case "jeepney_driver":
      p("M-14 6 L-21 -9 Q-22 -29 10 -23 L18 -14 L17 2 L12 -12 L-10 -10Z", ink, 1.8);
      p("M-20 -7 Q-23 -28 -3 -26 Q15 -26 17 -13 L30 -9 L13 -8 L4 -12Z", "#e63425", 2.4);
      p("M-19 -9 Q-10 -17 14 -13 L27 -10 L10 -11Z M-4 -22 L4 -20 L2 -16 L-5 -17Z", "#ffca2e");
      p("M-9 13 L-4 8 L4 8 L10 9 L12 13 L4 10Z M-9 15 L2 18 L11 15 L7 21 L-2 21Z", ink);
      break;
    case "office_worker":
      p("M-15 2 C-28 -12 -13 -26 -7 -22 Q1 -30 18 -27 L13 -23 L24 -23 Q21 -4 2 -8 L8 -13 L-5 -9 L-9 -14Z", ink, 2);
      p("M-7 -18 L0 -23 L15 -24 L2 -21 L7 -20 L-2 -16Z", "#575375");
      p("M-13 -3 L-1 -3 L-2 4 L-11 4Z M5 -3 L16 -3 L14 4 L6 4Z M-1 -2 H5", "#94dcff44", 1.6);
      break;
    case "tita_lola":
      p(
        "M-15 1 Q-27 -6 -21 -17 Q-24 -26 -13 -26 Q-6 -33 3 -26 Q16 -30 18 -20 Q24 -15 17 -1 L10 -14 Q6 -7 -9 -9Z",
        "#846e8b",
        2.4,
      );
      p("M-18 -12 Q-16 -24 -10 -22 Q-5 -29 6 -22 L14 -22 L0 -18 L3 -22Z", "#ffefe5");
      p("M-13 2 H0 Q-1 11 -10 7Z M5 2 H16 Q13 11 6 7Z M0 3 H5", "#ffe9d933", 1.4);
      flower(ctx, -17, 6, 0.34);
      break;
    case "balikbayan":
      p(
        "M-16 4 Q-18 -6 -24 -12 Q-27 -26 -15 -25 Q-8 -31 -1 -26 Q7 -31 14 -25 Q26 -24 17 -8 L15 2 L10 -13 Q1 -7 -9 -13Z",
        ink,
        2,
      );
      p("M-18 -19 L-9 -24 L-6 -20 L1 -24 L9 -21 L-1 -19 L-2 -17 L-7 -18Z", "#97523c");
      p("M-15 -4 L-1 -3 Q-2 9 -12 4Z M4 -3 L17 -4 Q14 9 6 4Z M-1 -2 H5", "#103150", 1.8);
      p("M-12 -2 L-9 3 L-6 3 L-9 -2Z M7 -2 L10 3 L12 2 L10 -2Z", "#57d7df");
      break;
  }
  ctx.restore();
}

// A tapered segment keeps elbows and knees connected across stride poses.
function segment(ctx: Ctx, from: Point, to: Point, start: number, end: number, fill: string, shade: string) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);
  ctx.save();
  ctx.translate(...from);
  ctx.rotate(-Math.atan2(dx, dy));
  paint(
    ctx,
    `M${-start} 0 Q0 ${-start * 1.6} ${start} 0 L${end} ${length} q${-end} ${end * 1.45} ${-2 * end} 0Z`,
    fill,
    2.2,
  );
  paint(ctx, `M${start - 1} 0 L${end - 1} ${length} l${-end} 2 L${start * 0.35} 6 L0 10Z`, shade);
  ctx.restore();
}

function drawFigure(
  ctx: Ctx,
  w: number,
  h: number,
  id: Cast,
  mood: NpcMood,
  stride: Stride,
  pose: NenaPose = "idle",
) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2, 0);
  ctx.lineJoin = "round";
  const [skin, shade, cloth, fold, pants] = colors[id];
  const p = (d: string, c: string, width = 0) => paint(ctx, d, c, width);
  const chef = id === "nena";
  const driver = id === "jeepney_driver";
  const elder = id === "tita_lola";
  const student = id === "estudyante";
  const visitor = id === "balikbayan";
  const serving = pose.startsWith("serve");
  const passing = pose.startsWith("walk_mid");
  const walking = passing || stride !== 0;
  const step = passing ? (pose === "walk_mid_a" ? 1 : -1) : stride;
  const spread = driver || visitor ? 1.16 : elder ? 1.07 : student ? 0.93 : 1;
  const lift = passing ? -2 : stride ? 2 : 0;

  for (const side of [-1, 1]) {
    const back = side * step === 1;
    const knee: Point = [side * (walking ? (back ? 10 : 16) : side < 0 ? 13 : 18), back ? 157 : 162];
    const heel: Point = [
      side * (passing ? 12 : walking ? (back ? 8 : 20) : side < 0 ? 17 : 24),
      back ? (passing ? 170 : 181) : 194,
    ];
    segment(ctx, [side * 12, 121 + lift], knee, 14, 10, pants, "#171426");
    segment(
      ctx,
      knee,
      heel,
      10,
      6,
      chef || elder || driver || visitor ? skin : pants,
      chef || elder || driver || visitor ? shade : "#171426",
    );
    ctx.save();
    ctx.translate(...heel);
    ctx.scale(side, 1);
    if (back) ctx.rotate(passing ? 0.17 : 0.49);
    p("M-7 -1 L5 -4 L10 1 L19 5 L20 11 H-8Z", chef ? "#bf263c" : student ? "#fff1d1" : pants, 2.5);
    p("M-7 8 L18 7 L19 10 H-7Z M1 0 L8 1 L10 4 H4Z", chef ? "#ffc936" : student ? "#e34322" : "#e7c2a4");
    ctx.restore();
  }
  ctx.translate(step * 2, lift);
  ctx.scale(spread, 1);
  if (student) p("M-13 68 Q-48 56 -43 93 L-44 122 L-14 127Z", "#2466ac", 3);
  if (chef) {
    p("M-25 104 L-50 122 L-37 124 L-49 143 L-24 128Z", "#d22246", 2);
    p("M-10 60 Q-38 58 -39 77 L-31 110 L-35 162 L26 166 L35 147 L25 110 L36 72 Q33 60 9 60Z", cloth, 3);
    p("M-30 74 L-15 90 L7 101 L-18 106 L-28 142Z M16 64 L28 66 L22 95Z", "#e59c6c");
    p(
      "M-21 62 L-12 61 L-9 76 L14 75 L17 61 L23 63 L20 94 L26 113 L34 160 Q17 172 -31 159 L-25 113 L-15 93Z",
      "#ed2837",
      2.5,
    );
    p(
      "M-16 79 L-6 94 L15 100 L-9 102 L-21 137 L-14 128 L-22 160 L-30 157 L-24 120Z M13 116 L24 137 L21 130 L31 156 L14 154Z",
      "#921841",
    );
    p("M-24 102 L24 99 L26 110 L-26 113Z", "#ffb42c", 2);
    p("M-30 152 L32 155 L33 159 L-30 156Z", "#ffd958");
    p("M-10 120 L17 118 L17 136 L4 142 L-10 137Z", "#be1b35", 1.8);
    flower(ctx, 4, 130, 0.72);
  } else {
    p("M-8 60 L-30 65 L-27 91 L-24 103 L-30 129 L26 132 L23 99 L30 66 L11 60Z", cloth, 3);
    p("M-28 69 L-10 99 L10 106 L-14 110 L-1 114 L-21 123 L17 128 L-28 127 L-23 103Z M21 85 L12 91 L25 80Z", fold);
    if (student) {
      p("M-19 63 L-6 91 L6 87 L18 62 L8 59 L2 75 L-8 61Z", "#24568c", 1.8);
      p("M-4 82 L5 80 L11 108 L5 114 L-2 108Z", "#f64031", 1.7);
      p("M-25 66 L-17 61 L-12 124 L-21 125Z", "#2689cf", 2);
    } else if (driver) {
      p("M-11 61 Q2 95 16 60Z", skin, 2);
      p("M-23 105 L25 80 L23 92 L-24 113Z M-24 119 L24 96 V99 L-25 124Z", "#d93417");
      p("M-28 70 Q-23 55 -11 60 L-11 111 L-26 110Z", "#fff3d6", 2);
      p("M-25 105 H-12 V109 H-25Z", "#dc2834");
    } else if (elder) {
      p("M-26 112 L26 111 L33 172 Q0 182 -32 172Z", "#662053", 2.5);
      p("M-17 63 Q-2 95 19 63 Q2 109 -17 63Z", "#fffaeb", 1.4);
      flower(ctx, -11, 93, 0.74);
      flower(ctx, 4, 103, 0.45);
      flower(ctx, 19, 86, 0.5);
    } else if (visitor) {
      p("M-12 62 H10 L18 131 L-9 129Z", "#fff4df", 1.7);
      for (const [x, y] of [
        [-20, 81],
        [-17, 108],
        [19, 83],
        [20, 115],
      ])
        flower(ctx, x, y, 0.58);
      p("M-11 64 L-24 74 L-10 87Z M10 63 L23 71 L12 89Z", "#73eeaf", 2);
    } else {
      p("M-15 64 H15 L1 116Z", "#f2f4ef", 2);
      p("M-4 65 H5 L6 95 L1 104 L-4 95Z", "#fc5a4c");
      p("M-15 63 L-23 78 L-14 80 L-19 84 L1 116Z M16 64 L23 76 L16 79 L21 82 L1 116Z", "#5a6eab", 1.8);
      p("M9 94 H22 V111 H9Z", "#f7efd8", 1.6);
      p("M10 96 H21 V100 H10Z", "#288da4");
    }
  }
  p("M-10 45 L-10 61 L2 70 L11 60 L9 46Z", skin, 2);
  p("M-9 50 L6 55 L-5 63 L-9 60Z", shade);
  for (const side of [-1, 1]) {
    const up = pose === "happy" || (side === 1 && pose === "work");
    const forward = side === step;
    const arm: Point = [side * 28, 72];
    const elbow: Point = [side * (up || serving ? 45 : walking ? 37 : 43), up ? 85 : 99];
    let wrist: Point = [side * 25, 117];
    if (serving) wrist = [side * 42, 116];
    else if (up) wrist = pose === "work" ? [65, 104] : [side * 59, 55];
    else if (passing) wrist = [side * (forward ? 26 : 39), forward ? 109 : 124];
    else if (walking) wrist = [side * (forward ? 19 : 49), forward ? 86 : 120];
    else if (pose === "flustered" && side === 1) wrist = [31, 59];
    else if ((student && side === -1) || (elder && side === 1)) wrist = [side * 19, 83];
    else if ((driver || visitor || chef) && side === 1) wrist = [side * 35, 130];
    else if (id === "office_worker" && side === 1) wrist = [9, 99];
    segment(ctx, arm, elbow, 10, 7, cloth, chef ? "#de9865" : fold);
    segment(ctx, elbow, wrist, 7, 4.8, skin, shade);
    ctx.save();
    ctx.translate(...wrist);
    ctx.scale(side, 1);
    if (elder && side === 1 && !walking) {
      p("M0 3 Q-28 -9 -11 -30 Q8 -23 0 3Z", "#ffcb57", 2);
      p("M0 1 L-11 -27 L-4 -12 L0 -20Z", "#ae5735");
    }
    p("M-6 -3 L-2 -8 L5 -6 L7 2 L3 8 L-4 7 L-7 3Z", skin, 2);
    p("M-6 1 L0 -3 L-3 3 L5 4 L2 7 L-4 6Z", shade);
    ctx.restore();
  }
  drawHead(ctx, id, mood);
  if (serving) {
    p("M-54 108 Q-4 95 54 108 L49 117 Q0 128 -50 117Z", "#b25226", 2.8);
    p("M-52 108 Q0 97 52 108 Q0 120 -52 108Z", "#ffcd4e", 1.8);
    p("M-31 102 Q-31 82 -16 89 Q-8 81 1 90 Q11 91 12 104Z", "#fff7d7", 2);
    p("M7 98 Q11 83 19 91 Q23 82 33 90 L38 99Z", "#d75d25", 2);
    p("M-38 98 Q0 104 42 97 L29 110 L-26 110Z", "#fffcf2", 2.2);
    p("M-32 103 L35 103 L31 106 H-29Z", "#198495");
  }
  if (pose === "work") p("M61 92 L77 136 Q88 148 80 151 Q68 151 70 138 L58 94Z", "#e09140", 2);
  if (mood === "stressed") p("M29 24 Q44 48 30 48 Q19 47 29 24Z", "#47d9ff", 2);
  if (mood === "angry") p("M24 17 L29 7 L33 15 L43 12 L38 21 L45 27 L34 25 L29 32 L29 22Z", "#ff372f", 1.7);
  ctx.restore();
}

export function drawAlingNena(ctx: Ctx, w: number, h: number, pose: NenaPose = "idle"): void {
  const stride = pose === "walk_a" || pose === "serve_a" ? 1 : pose === "walk_b" || pose === "serve_b" ? -1 : 0;
  const mood = pose === "flustered" ? "stressed" : pose === "happy" || pose.startsWith("serve") ? "happy" : "ok";
  drawFigure(ctx, w, h, "nena", mood, stride, pose);
}

export function drawNpcCustomer(
  ctx: Ctx,
  w: number,
  h: number,
  archetype: CustomerArchetypeId,
  mood: NpcMood = "happy",
  stride: Stride = 0,
): void {
  drawFigure(ctx, w, h, archetype, mood, stride);
}
