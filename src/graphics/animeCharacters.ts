import Phaser from "phaser";
import type { CustomerArchetypeId } from "../types/game";
import { ANIME_INK } from "./animeFood";

export type NenaPose = "idle" | "walk_a" | "walk_b" | "serve" | "happy" | "flustered";
export type NpcMood = "happy" | "ok" | "stressed" | "angry" | "eating";

const CHAR_W = 192;
const CHAR_H = 224;

const NENA_POSES: NenaPose[] = ["idle", "walk_a", "walk_b", "serve", "happy", "flustered"];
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

export function npcTextureKey(archetype: CustomerArchetypeId, mood: NpcMood): string {
  return `anime_npc_${archetype}_${mood}`;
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
      const key = npcTextureKey(arch, mood);
      if (scene.textures.exists(key)) continue;
      const tex = scene.textures.createCanvas(key, CHAR_W, CHAR_H);
      if (!tex) continue;
      drawNpcCustomer(tex.getContext(), CHAR_W, CHAR_H, arch, mood);
      tex.refresh();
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

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

type Cast = CustomerArchetypeId | "nena";

// All portrait paths share the same centerline, with eyes at y=91.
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
  paint(ctx, "M0 -8 C6 -14 12 -6 8 -2 C16 1 11 11 5 8 C4 15 -6 13 -6 7 C-14 9 -15 -1 -8 -3 C-11 -10 -3 -13 0 -8Z", "#fff9dd", 2);
  paint(ctx, "M-4 0 Q0 -8 4 0 Q0 8 -4 0", "#ffaf15");
  ctx.restore();
}

function drawPortrait(ctx: CanvasRenderingContext2D, cx: number, id: Cast, mood: NpcMood): void {
  ctx.save();
  ctx.translate(cx, 0);
  ctx.lineJoin = "round";
  const { skin, skinShadow, hair, hairShine } = id === "nena"
    ? { skin: "#f6ba87", skinShadow: "#d67d5e", hair: "#301e30", hairShine: "#96545a" }
    : NPC_STYLES[id];
  const shape = (path: string, color: string, width = 0) => paint(ctx, path, color, width);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    shape("M35 90 C49 80 54 104 36 105Z", skin, 3);
    shape("M40 95 Q47 89 44 99Z", skinShadow);
    ctx.restore();
  }
  const jaw = id === "jeepney_driver" || id === "balikbayan"
    ? "M-42 87 C-42 31 42 31 42 87 Q44 132 0 132 Q-44 132 -42 87Z"
    : "M-41 88 C-43 31 43 31 41 88 C41 111 18 131 0 131 C-18 131 -41 111 -41 88Z";
  shape(jaw, skinShadow, 3.4);
  shape("M-39 89 C-39 43 35 43 35 88 Q33 117 0 125 Q-34 119 -39 89", skin);
  if (mood === "angry") {
    const gloom = ctx.createLinearGradient(0, 62, 0, 101);
    gloom.addColorStop(0, "#671b4ab3");
    gloom.addColorStop(1, "#671b4a00");
    ctx.fillStyle = gloom;
    ctx.fill(new Path2D(jaw));
  }
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = "#f0455850";
    ctx.beginPath();
    ctx.ellipse(24, 104, 8, 4, -0.1, 0, 2 * Math.PI);
    ctx.fill();
    shape("M20 106 L23 101 L22 106 M25 106 L28 101 L27 106", "#c5444188");
    ctx.restore();
  }
  shape("M0 98 L-3 103 L2 104Z", "#ad483879");

  switch (id) {
    case "nena":
      // Swept waves, a knotted scarf and a cluster of sampaguita.
      shape("M-39 99 C-60 59 -32 27 3 35 C47 30 56 77 38 98 Q36 70 19 58 Q8 74 -17 71 L-7 64 Q-38 75 -39 99Z", hair, 3.5);
      shape("M-39 73 Q-32 43 10 46 Q-3 58 -21 62 L-15 56Z M20 47 Q36 48 41 71Z", hairShine);
      shape("M-42 60 Q-15 16 34 47 Q-4 34 -42 66Z", "#ff3c49", 2.5);
      shape("M-30 49 Q-24 41 -9 40 L-16 44Z", "#ffdc62");
      shape("M-31 51 Q-58 51 -53 34 L-36 42 Q-43 23 -31 21 Q-20 31 -31 51Z", "#ee3255", 3);
      flower(ctx, -33, 49, 0.94);
      flower(ctx, -43, 61, 0.55);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        shape("M40 101 Q50 115 40 116 Q30 115 40 101Z", "#ffc536", 2);
        ctx.restore();
      }
      break;
    case "estudyante":
      shape("M-39 95 L-51 78 L-44 76 L-54 56 L-40 58 L-45 39 L-24 45 Q-16 29 7 25 L2 36 Q23 23 47 39 L35 46 Q54 56 47 85 L41 79 L38 96 L28 66 L16 73 L11 60 Q2 74 -13 78 L-8 64 L-29 73 L-28 66Z", hair, 3.4);
      shape("M-38 57 L-17 48 L-22 55 L3 42 L-1 50 L26 42 L4 56 L7 51 L-21 63 L-16 56Z", "#57518e");
      shape("M26 56 L40 65 L38 69 L24 60Z M31 51 L43 58 L42 61 L29 55Z", "#ffbd3a");
      break;
    case "jeepney_driver":
      shape("M-40 96 Q-61 49 -28 42 Q-23 29 -8 34 Q8 19 22 35 Q52 39 41 93 L34 87 L30 60 L-32 60 L-34 89Z", hair, 3);
      shape("M-31 48 Q-22 32 -9 41 Q-4 30 11 36Z", hairShine);
      shape("M37 59 Q54 39 64 52 L48 65 Q62 66 60 83 L39 73Z", "#e12a34", 3);
      shape("M-45 58 Q-8 33 44 55 L45 74 Q1 58 -44 75Z", "#df283b", 3.5);
      shape("M-43 62 Q-5 40 43 59 L43 63 Q-8 46 -43 67Z", "#ffd144");
      shape("M0 106 C-10 99 -11 111 -20 109 Q-16 117 0 110 Q16 117 20 109 C11 111 10 99 0 106", hair);
      break;
    case "office_worker":
      shape("M-39 98 Q-58 48 -21 41 C-6 21 22 45 41 31 L36 42 L50 40 Q47 54 40 60 Q49 66 39 95 L28 62 Q-1 74 -20 59 Q-34 64 -39 98Z", hair, 3.3);
      shape("M-15 44 Q-4 36 30 45 Q13 54 -4 46 L2 52Z M-38 66 Q-36 48 -24 48Z", hairShine);
      break;
    case "tita_lola":
      shape("M-39 95 Q-59 73 -43 53 Q-46 34 -25 34 Q-13 18 4 32 Q29 20 34 39 Q56 45 46 65 Q53 81 38 93 Q36 69 13 58 Q-8 78 -27 66Z", hair, 3.3);
      shape("M-38 59 Q-42 42 -25 41 Q-13 25 4 39 Q25 29 26 44 Q10 40 -3 56 L1 47 Q-17 62 -30 53 L-15 46Z M20 53 Q43 39 40 67Z", hairShine);
      for (const x of [-41, 41]) {
        ctx.beginPath();
        ctx.arc(x, 104, 5.5, 0, 2 * Math.PI);
        ctx.fillStyle = "#fffaed";
        ctx.fill();
        ctx.stroke();
      }
      break;
    case "balikbayan":
      shape("M-40 91 Q-48 71 -40 63 C-61 42 -33 24 -12 31 Q16 39 33 22 L31 36 L46 32 Q46 45 39 52 Q51 71 39 89 L29 60 Q7 77 -29 63Z", hair, 3.5);
      shape("M-39 53 Q-36 32 -17 40 Q3 47 21 38 Q0 57 -24 49 L-16 55Z", hairShine);
      shape("M-8 125 L-5 121 L0 124 L5 121 L8 125 L0 132Z", hair);
      break;
  }
  ctx.restore();
}

function drawAnimeEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  irisTop: string,
  irisBot: string,
  mood: "happy" | "ok" | "stressed" | "angry" | "eating",
  isRight: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  if (mood === "eating") {
    // Joyful curved anime ^ ^ eyes
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 3, 9, Math.PI * 1.12, Math.PI * 1.88, false);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const side = isRight ? 1 : -1;
  if (mood === "angry") {
    ctx.rotate(-0.32 * side);
    ctx.scale(1.04, 0.77);
  } else if (mood === "stressed") {
    ctx.rotate(0.15 * side);
  }

  // Sclera
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 11.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iris gradient
  const grad = ctx.createLinearGradient(0, -9, 0, 10);
  grad.addColorStop(0, irisTop);
  grad.addColorStop(1, irisBot);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 1, 7.6, 9.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pupil
  ctx.fillStyle = ANIME_INK;
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 3.8, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dual anime catchlights
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-2.8, -3.6, 3.2, 2.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(2.6, 4.2, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Thick upper anime eyelash
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 4.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 1, 10, Math.PI * 1.08, Math.PI * 1.92, false);
  ctx.stroke();

  ctx.save();
  ctx.scale(side, 1);
  paint(ctx, "M4 -8 L15 -10 L9 -3Z", ANIME_INK);
  ctx.restore();

  // Subtle lower lash
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, Math.PI * 0.2, Math.PI * 0.8, false);
  ctx.stroke();

  // Expressive eyebrows
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  if (mood === "angry") {
    if (isRight) {
      ctx.moveTo(-9, -12);
      ctx.lineTo(8, -18);
    } else {
      ctx.moveTo(-8, -18);
      ctx.lineTo(9, -12);
    }
  } else if (mood === "stressed") {
    if (isRight) {
      ctx.moveTo(-8, -17);
      ctx.lineTo(8, -12);
    } else {
      ctx.moveTo(-8, -12);
      ctx.lineTo(8, -17);
    }
  } else if (mood === "happy") {
    ctx.arc(0, -10, 9, Math.PI * 1.18, Math.PI * 1.82, false);
  } else {
    ctx.moveTo(-7, -15);
    ctx.quadraticCurveTo(0, -17, 7, -15);
  }
  ctx.stroke();

  ctx.restore();
}

function drawAnimeMouth(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mood: "happy" | "ok" | "stressed" | "angry" | "eating"
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";

  if (mood === "happy" || mood === "eating") {
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.moveTo(-9, -1);
    ctx.quadraticCurveTo(0, 1, 9, -1);
    ctx.quadraticCurveTo(8, 11, 0, 11);
    ctx.quadraticCurveTo(-8, 11, -9, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cute tongue
    ctx.fillStyle = "#fda4af";
    ctx.beginPath();
    ctx.ellipse(0, 7.5, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === "ok") {
    ctx.beginPath();
    ctx.moveTo(-7, 1);
    ctx.quadraticCurveTo(0, 6.5, 7, 1);
    ctx.stroke();
  } else if (mood === "stressed") {
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.quadraticCurveTo(-4, 0, 0, 4);
    ctx.quadraticCurveTo(4, 8, 8, 4);
    ctx.stroke();
  } else {
    // Angry gritted/shouting mouth
    ctx.fillStyle = "#991b1b";
    ctx.beginPath();
    ctx.moveTo(-9, 7);
    ctx.quadraticCurveTo(0, -2, 9, 7);
    ctx.quadraticCurveTo(0, 10, -9, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawEmotionBadge(
  ctx: CanvasRenderingContext2D,
  mood: "happy" | "ok" | "stressed" | "angry" | "eating" | "flustered"
): void {
  if (mood === "stressed" || mood === "flustered") {
    // Glossy cyan anime sweatdrop
    ctx.save();
    ctx.translate(142, 62);
    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.bezierCurveTo(10, 0, 10, 13, 0, 14);
    ctx.bezierCurveTo(-10, 13, -10, 0, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(-3, 2, 2.2, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (mood === "angry") {
    // Classic anime cross-vein mark
    ctx.save();
    ctx.translate(150, 37);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(4, 12);
      ctx.quadraticCurveTo(5, 5, 12, 4);
      ctx.stroke();
    }
    ctx.restore();
  } else if (mood === "happy" || mood === "eating") {
    // Golden anime sparkles
    const drawStar = (sx: number, sy: number, r: number, color: string) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = color;
      ctx.strokeStyle = ANIME_INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.25, r, 0);
      ctx.quadraticCurveTo(r * 0.25, r * 0.25, 0, r);
      ctx.quadraticCurveTo(-r * 0.25, r * 0.25, -r, 0);
      ctx.quadraticCurveTo(-r * 0.25, -r * 0.25, 0, -r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawStar(32, 34, 9, "#fde047");
    drawStar(159, 39, 7, "#fef08a");
  }
}

export function drawAlingNena(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pose: NenaPose = "idle"
): void {
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;

  const walkShift = pose === "walk_a" ? -5 : pose === "walk_b" ? 5 : 0;
  const bobY = pose === "walk_a" || pose === "walk_b" ? -4 : pose === "happy" ? -5 : 0;

  // Ground shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.25)";
  ctx.beginPath();
  ctx.ellipse(cx, 206, 42, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bobY);

  // Tsinelas / legs with animated step
  const leftFootY = pose === "walk_a" ? 194 : 200;
  const rightFootY = pose === "walk_b" ? 194 : 200;

  // Legs
  ctx.fillStyle = "#e3a67b";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  roundRect(ctx, cx - 22 + walkShift * 0.4, 174, 14, 24, 6);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, cx + 8 - walkShift * 0.4, 174, 14, 24, 6);
  ctx.fill();
  ctx.stroke();

  // Signature Filipino tsinelas (coral-red slippers)
  for (const [fx, fy] of [[cx - 16 + walkShift * 0.5, leftFootY], [cx + 16 - walkShift * 0.5, rightFootY]] as const) {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.ellipse(fx, fy, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(fx - 5, fy - 1);
    ctx.lineTo(fx, fy - 5);
    ctx.lineTo(fx + 5, fy - 1);
    ctx.stroke();
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 3.2;
  }

  // Hair back bun (behind head)
  ctx.fillStyle = "#2b1b17";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(cx, 32, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Gloss highlight on bun
  ctx.fillStyle = "#5c3d31";
  ctx.beginPath();
  ctx.ellipse(cx - 7, 25, 8, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Neck and shoulder line behind the head.
  ctx.save();
  ctx.translate(cx, 0);
  paint(ctx, "M-24 139 Q-20 123 0 122 Q20 123 24 139Z", "#cf755a", 3);
  ctx.restore();

  // Crisp white puffed-sleeve Filipino blouse
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.moveTo(cx - 34, 134);
  ctx.quadraticCurveTo(cx - 38, 168, cx - 30, 184);
  ctx.lineTo(cx + 30, 184);
  ctx.quadraticCurveTo(cx + 38, 168, cx + 34, 134);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Puffed sleeves
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#fff7ed";
    ctx.beginPath();
    ctx.ellipse(cx + dir * 35, 144, 15, 13, dir * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Vibrant crimson & mango-gold fiesta apron
  ctx.fillStyle = "#e11d48";
  ctx.beginPath();
  ctx.moveTo(cx - 24, 136);
  ctx.lineTo(cx + 24, 136);
  ctx.lineTo(cx + 33, 185);
  ctx.quadraticCurveTo(cx, 193, cx - 33, 185);
  ctx.closePath();
  ctx.fill();

  // Cel shading on right side of apron
  ctx.save();
  ctx.clip();
  ctx.translate(cx, 0);
  paint(ctx, "M-32 134 H32 V192 H10 L17 172 L6 175 L19 143 H-32Z", "#ad123c");
  ctx.translate(-cx, 0);
  // Gold embroidered fiesta border along hem
  ctx.fillStyle = "#facc15";
  ctx.fillRect(cx - 36, 176, 72, 6);
  ctx.restore();
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, 0);
  paint(ctx, "M-26 147 Q0 151 26 147 L27 153 Q0 157 -27 153Z", "#ffdb54", 1.7);
  ctx.restore();

  // Apron front pocket with floral emblem
  ctx.fillStyle = "#fb7185";
  roundRect(ctx, cx - 16, 156, 32, 18, 6);
  ctx.fill();
  ctx.stroke();
  flower(ctx, cx, 165, 0.65);
  ctx.fillStyle = "#fff4c0";
  for (let i = -3; i <= 3; i++) ctx.fillRect(cx + i * 8 - 2, 177, 4, 4);

  // Apron neck strap
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 17, 136);
  ctx.lineTo(cx - 10, 126);
  ctx.moveTo(cx + 17, 136);
  ctx.lineTo(cx + 10, 126);
  ctx.stroke();

  // Arms & hands
  ctx.fillStyle = "#f0b78e";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  if (pose === "serve") {
    // Raised hands holding bamboo bilao tray
    ctx.beginPath();
    ctx.ellipse(cx - 42, 152, 9, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 42, 152, 9, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Woven bamboo serving tray
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.ellipse(cx, 157, 50, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.ellipse(cx, 155, 43, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === "happy") {
    // Cheerful raised arms
    ctx.beginPath();
    ctx.ellipse(cx - 46, 136, 9, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 46, 136, 9, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(cx - 40, 158 + walkShift * 0.4, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 40, 158 - walkShift * 0.4, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const faceMood: NpcMood =
    pose === "flustered" ? "stressed" : pose === "happy" ? "eating" : "happy";
  drawPortrait(ctx, cx, "nena", faceMood);
  drawAnimeEye(ctx, cx - 16, 91, "#7c2d12", "#f59e0b", faceMood, false);
  drawAnimeEye(ctx, cx + 16, 91, "#7c2d12", "#f59e0b", faceMood, true);
  drawAnimeMouth(ctx, cx, 110, faceMood);

  if (pose === "flustered") drawEmotionBadge(ctx, "flustered");
  if (pose === "happy") drawEmotionBadge(ctx, "happy");

  ctx.restore();
}

interface NpcStyle {
  skin: string;
  skinShadow: string;
  hair: string;
  hairShine: string;
  irisTop: string;
  irisBot: string;
  shirt: string;
  shirtShadow: string;
  accent: string;
}

const NPC_STYLES: Record<CustomerArchetypeId, NpcStyle> = {
  estudyante: {
    skin: "#f7caa8",
    skinShadow: "#e5a87e",
    hair: "#1e1b2e",
    hairShine: "#6366f1",
    irisTop: "#1e3a8a",
    irisBot: "#38bdf8",
    shirt: "#ffffff",
    shirtShadow: "#dbeafe",
    accent: "#1d4ed8",
  },
  jeepney_driver: {
    skin: "#df9d6c",
    skinShadow: "#c27c4d",
    hair: "#271b16",
    hairShine: "#78533f",
    irisTop: "#451a03",
    irisBot: "#d97706",
    shirt: "#facc15",
    shirtShadow: "#ca8a04",
    accent: "#dc2626",
  },
  office_worker: {
    skin: "#f5c7a3",
    skinShadow: "#df9f74",
    hair: "#261c1a",
    hairShine: "#7c5c52",
    irisTop: "#312e81",
    irisBot: "#818cf8",
    shirt: "#bae6fd",
    shirtShadow: "#7dd3fc",
    accent: "#1e3a8a",
  },
  tita_lola: {
    skin: "#f1be98",
    skinShadow: "#d99b72",
    hair: "#57534e",
    hairShine: "#d6d3d1",
    irisTop: "#4a1d32",
    irisBot: "#db2777",
    shirt: "#f472b6",
    shirtShadow: "#db2777",
    accent: "#fdf2f8",
  },
  balikbayan: {
    skin: "#e9ae82",
    skinShadow: "#cd8c5f",
    hair: "#2d1d15",
    hairShine: "#925e3c",
    irisTop: "#064e3b",
    irisBot: "#10b981",
    shirt: "#10b981",
    shirtShadow: "#047857",
    accent: "#facc15",
  },
};

export function drawNpcCustomer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  archetype: CustomerArchetypeId,
  mood: NpcMood = "happy"
): void {
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const s = NPC_STYLES[archetype];

  // Ground shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.24)";
  ctx.beginPath();
  ctx.ellipse(cx, 206, 40, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back accessories (backpack for student, back hair wave for tita/lola)
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.4;
  if (archetype === "estudyante") {
    ctx.fillStyle = "#1d4ed8";
    roundRect(ctx, cx - 40, 134, 80, 48, 14);
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "tita_lola") {
    // Soft silver-streaked chignon bob behind head
    ctx.fillStyle = s.hair;
    ctx.beginPath();
    ctx.arc(cx, 94, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Legs / shoes
  ctx.fillStyle = archetype === "office_worker" ? "#1e293b" : "#334155";
  roundRect(ctx, cx - 22, 178, 16, 24, 6);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, cx + 6, 178, 16, 24, 6);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, 0);
  paint(ctx, "M-24 138 Q-19 119 0 120 Q19 119 24 138Z", s.skinShadow, 3);
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    paint(ctx, "M6 196 H21 Q33 197 29 205 H5Z", archetype === "estudyante" ? "#f9f4e9" : "#382433", 3);
    paint(ctx, "M24 144 Q43 138 45 164 C51 179 32 180 31 170Z", s.skin, 3);
    paint(ctx, "M22 133 Q44 128 48 154 L30 160Z", s.shirt, 3);
    ctx.restore();
  }
  ctx.restore();

  // Torso / shirt with 2-tone cel shading
  ctx.fillStyle = s.shirt;
  ctx.beginPath();
  ctx.moveTo(cx - 34, 134);
  ctx.quadraticCurveTo(cx - 38, 170, cx - 30, 186);
  ctx.lineTo(cx + 30, 186);
  ctx.quadraticCurveTo(cx + 38, 170, cx + 34, 134);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.translate(cx, 0);
  paint(ctx, "M-35 132 H38 V190 H-35 V179 L20 182 L12 172 L27 175 L22 163 L24 140 H-35Z", s.shirtShadow);
  ctx.translate(-cx, 0);
  ctx.restore();
  ctx.stroke();

  // Archetype-specific Filipino outfit details!
  if (archetype === "estudyante") {
    // Navy sailor/school collar + ribbon tie + backpack straps
    ctx.fillStyle = "#1e3a8a";
    ctx.beginPath();
    ctx.moveTo(cx - 26, 134);
    ctx.lineTo(cx, 154);
    ctx.lineTo(cx + 26, 134);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(cx, 148);
    ctx.lineTo(cx - 7, 165);
    ctx.lineTo(cx, 170);
    ctx.lineTo(cx + 7, 165);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Backpack straps
    ctx.fillStyle = "#2563eb";
    roundRect(ctx, cx - 28, 134, 9, 44, 4);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 19, 134, 9, 44, 4);
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "jeepney_driver") {
    // Iconic white "Good Morning" towel draped over left shoulder!
    ctx.fillStyle = "#fffdf9";
    roundRect(ctx, cx - 32, 130, 19, 48, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(cx - 30, 164, 15, 4);
    ctx.fillRect(cx - 30, 171, 15, 3);
    // Collar scoop
    ctx.fillStyle = s.skin;
    ctx.beginPath();
    ctx.arc(cx, 136, 12, 0, Math.PI, false);
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "office_worker") {
    // Crisp white collar + navy ID lanyard & Makati/BGC office badge
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(cx - 18, 134);
    ctx.lineTo(cx - 4, 146);
    ctx.lineTo(cx, 136);
    ctx.lineTo(cx + 4, 146);
    ctx.lineTo(cx + 18, 134);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // ID lanyard
    ctx.strokeStyle = "#1d4ed8";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 11, 138);
    ctx.lineTo(cx, 162);
    ctx.lineTo(cx + 11, 138);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.4;
    roundRect(ctx, cx - 9, 160, 18, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(cx - 6, 163, 12, 4);
  } else if (archetype === "tita_lola") {
    // Pearl necklace
    for (let i = -3; i <= 3; i += 1) {
      ctx.fillStyle = "#fffbeb";
      ctx.strokeStyle = ANIME_INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx + i * 6.5, 138 + Math.cos(i * 0.45) * 6, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Woven Filipino pamaypay hand fan held on right
    ctx.save();
    ctx.translate(cx + 34, 158);
    ctx.rotate(0.35);
    ctx.fillStyle = "#fde68a";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(-18, -10, 0, -24);
    ctx.quadraticCurveTo(18, -10, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -20);
    ctx.stroke();
    ctx.restore();
  } else if (archetype === "balikbayan") {
    // Crisp white tee under open tropical aloha shirt with hibiscus dots
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 10, 135, 20, 50);
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 10, 135);
    ctx.lineTo(cx - 10, 185);
    ctx.moveTo(cx + 10, 135);
    ctx.lineTo(cx + 10, 185);
    ctx.stroke();
    // Tropical gold flowers on shirt
    for (const [fx, fy] of [[cx - 22, 152], [cx + 22, 162], [cx - 20, 173], [cx + 20, 145]] as const) {
      flower(ctx, fx, fy, 0.47);
    }
  }

  ctx.save();
  ctx.translate(cx, 0);
  switch (archetype) {
    case "office_worker":
      paint(ctx, "M-33 134 H-20 L-9 184 H-29Z M33 134 H20 L9 184 H29Z", "#283960", 2);
      paint(ctx, "M-20 134 L-28 147 L-13 162Z M20 134 L28 147 L13 162Z", "#546594");
      break;
    case "jeepney_driver":
      paint(ctx, "M-11 163 L31 151 V157 L-11 169Z M-11 174 L31 162 V165 L-11 177Z", "#e54726");
      break;
    case "tita_lola":
      flower(ctx, -19, 157, 0.7);
      flower(ctx, -9, 169, 0.45);
      flower(ctx, 10, 163, 0.55);
      break;
    case "estudyante":
      paint(ctx, "M-31 178 H31 L32 186 H-32Z", "#23347c", 2);
      break;
    case "balikbayan":
      paint(ctx, "M-11 134 L-25 142 L-11 151Z M11 134 L25 142 L11 151Z", "#6bdabe", 2);
      break;
  }
  ctx.restore();

  drawPortrait(ctx, cx, archetype, mood);

  // Eyes & mouth
  drawAnimeEye(ctx, cx - 16, 91, s.irisTop, s.irisBot, mood, false);
  drawAnimeEye(ctx, cx + 16, 91, s.irisTop, s.irisBot, mood, true);
  drawAnimeMouth(ctx, cx, archetype === "jeepney_driver" ? 114 : 111, mood);

  // Glasses for Office Worker, Sunglasses for Balikbayan!
  if (archetype === "office_worker") {
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.6;
    ctx.fillStyle = "rgba(224, 242, 254, 0.25)";
    roundRect(ctx, cx - 30, 81, 25, 19, 5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 5, 81, 25, 19, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 5, 89);
    ctx.lineTo(cx + 5, 89);
    ctx.stroke();
    // Anime lens glint
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 25, 86);
    ctx.lineTo(cx - 19, 95);
    ctx.moveTo(cx + 10, 86);
    ctx.lineTo(cx + 16, 95);
    ctx.stroke();
  } else if (archetype === "balikbayan") {
    // Stylish tinted tropical sunglasses
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.8;
    roundRect(ctx, cx - 31, 80, 27, 20, 7);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 4, 80, 27, 20, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 4, 88);
    ctx.lineTo(cx + 4, 88);
    ctx.stroke();
    // Tropical sunset reflection streak
    ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 26, 86);
    ctx.lineTo(cx - 14, 95);
    ctx.moveTo(cx + 9, 86);
    ctx.lineTo(cx + 21, 95);
    ctx.stroke();
  }

  drawEmotionBadge(ctx, mood);
  ctx.restore();
}
