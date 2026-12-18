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
  canvas.width = CHAR_W;
  canvas.height = CHAR_H;
  const ctx = canvas.getContext("2d");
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
    // Cute tongue
    ctx.fillStyle = "#fda4af";
    ctx.beginPath();
    ctx.ellipse(0, 7.5, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
    ctx.translate(138, 50);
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
    drawStar(40, 42, 9, "#fde047");
    drawStar(152, 48, 7, "#fef08a");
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

  // Fiesta crimson & gold hair ribbon on bun
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.ellipse(cx - 15, 42, 11, 6, -0.35, 0, Math.PI * 2);
  ctx.ellipse(cx + 15, 42, 11, 6, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(cx, 43, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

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
  ctx.fillStyle = "#be123c";
  ctx.fillRect(cx + 6, 136, 36, 62);
  // Gold embroidered fiesta border along hem
  ctx.fillStyle = "#facc15";
  ctx.fillRect(cx - 36, 176, 72, 6);
  ctx.restore();
  ctx.stroke();

  // Apron front pocket with floral emblem
  ctx.fillStyle = "#fb7185";
  roundRect(ctx, cx - 16, 156, 32, 18, 6);
  ctx.fill();
  ctx.stroke();
  // Tiny yellow sampaguita/flower motif on pocket
  ctx.fillStyle = "#fef08a";
  ctx.beginPath();
  ctx.arc(cx, 165, 4, 0, Math.PI * 2);
  ctx.fill();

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
    ctx.ellipse(cx + 46, 136, 9, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(cx - 40, 158 + walkShift * 0.4, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, 158 - walkShift * 0.4, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head (warm morena anime skin)
  ctx.fillStyle = "#f4be96";
  ctx.beginPath();
  ctx.ellipse(cx, 88, 42, 41, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cel shadow crescent along chin/right cheek
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#e09f74";
  ctx.beginPath();
  ctx.ellipse(cx + 14, 98, 42, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f6c6a2";
  ctx.beginPath();
  ctx.ellipse(cx - 4, 82, 38, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.stroke();

  // Soft anime cheek blush
  ctx.fillStyle = "rgba(244, 63, 94, 0.28)";
  ctx.beginPath();
  ctx.ellipse(cx - 24, 102, 8.5, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 24, 102, 8.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front anime bangs & framing hair locks
  ctx.fillStyle = "#2b1b17";
  ctx.beginPath();
  ctx.moveTo(cx - 45, 86);
  ctx.bezierCurveTo(cx - 48, 44, cx - 18, 38, cx, 40);
  ctx.bezierCurveTo(cx + 18, 38, cx + 48, 44, cx + 45, 86);
  ctx.quadraticCurveTo(cx + 36, 68, cx + 26, 66);
  ctx.lineTo(cx + 16, 77);
  ctx.lineTo(cx + 6, 63);
  ctx.lineTo(cx - 6, 78);
  ctx.lineTo(cx - 18, 65);
  ctx.quadraticCurveTo(cx - 34, 68, cx - 45, 86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Anime hair angel-ring highlight arc
  ctx.strokeStyle = "#8c624d";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, 66, 26, Math.PI * 1.18, Math.PI * 1.82, false);
  ctx.stroke();

  // Expressive anime eyes & mouth
  const faceMood: NpcMood =
    pose === "flustered" ? "stressed" : pose === "happy" ? "eating" : "happy";
  drawAnimeEye(ctx, cx - 16, 91, "#7c2d12", "#f59e0b", faceMood, false);
  drawAnimeEye(ctx, cx + 16, 91, "#7c2d12", "#f59e0b", faceMood, true);
  drawAnimeMouth(ctx, cx, 110, faceMood);

  // Tiny anime nose dot
  ctx.fillStyle = "#c07d56";
  ctx.beginPath();
  ctx.arc(cx, 100, 1.8, 0, Math.PI * 2);
  ctx.fill();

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
  ctx.fillStyle = s.shirtShadow;
  ctx.fillRect(cx + 6, 134, 34, 56);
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
    ctx.fillStyle = "#fde047";
    for (const [fx, fy] of [[cx - 22, 152], [cx + 22, 162], [cx - 20, 173], [cx + 20, 145]] as const) {
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Head
  ctx.fillStyle = s.skin;
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.ellipse(cx, 88, 41, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cel face shadow
  ctx.save();
  ctx.clip();
  ctx.fillStyle = s.skinShadow;
  ctx.beginPath();
  ctx.ellipse(cx + 14, 98, 40, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = s.skin;
  ctx.beginPath();
  ctx.ellipse(cx - 4, 82, 37, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Angry anime upper forehead gloom shadow
  if (mood === "angry") {
    const gloom = ctx.createLinearGradient(0, 48, 0, 86);
    gloom.addColorStop(0, "rgba(45, 20, 40, 0.45)");
    gloom.addColorStop(1, "rgba(45, 20, 40, 0)");
    ctx.fillStyle = gloom;
    ctx.fillRect(cx - 45, 48, 90, 38);
  }
  ctx.restore();
  ctx.stroke();

  // Cheek blush
  ctx.fillStyle = "rgba(244, 63, 94, 0.25)";
  ctx.beginPath();
  ctx.ellipse(cx - 24, 102, 7.5, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 24, 102, 7.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair styles per Filipino archetype
  ctx.fillStyle = s.hair;
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.4;
  if (archetype === "estudyante") {
    // Spiky-cute anime bangs
    ctx.beginPath();
    ctx.moveTo(cx - 45, 86);
    ctx.bezierCurveTo(cx - 46, 38, cx + 46, 38, cx + 45, 86);
    ctx.lineTo(cx + 31, 66);
    ctx.lineTo(cx + 20, 80);
    ctx.lineTo(cx + 8, 63);
    ctx.lineTo(cx - 4, 81);
    ctx.lineTo(cx - 18, 64);
    ctx.lineTo(cx - 32, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "jeepney_driver") {
    // Short hair + vibrant red-gold fiesta bandana/cap!
    ctx.beginPath();
    ctx.arc(cx, 78, 43, Math.PI, Math.PI * 2, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red jeepney driver bandana
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(cx - 43, 72);
    ctx.quadraticCurveTo(cx, 32, cx + 43, 72);
    ctx.quadraticCurveTo(cx, 62, cx - 43, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold jeepney stripe on bandana
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 36, 65);
    ctx.quadraticCurveTo(cx, 54, cx + 36, 65);
    ctx.stroke();
    // Bandana knot tails on right
    ctx.fillStyle = "#dc2626";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + 40, 66);
    ctx.lineTo(cx + 55, 58);
    ctx.lineTo(cx + 51, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "office_worker") {
    // Sleek side-parted Makati hair
    ctx.beginPath();
    ctx.moveTo(cx - 44, 84);
    ctx.bezierCurveTo(cx - 46, 38, cx + 46, 38, cx + 44, 84);
    ctx.quadraticCurveTo(cx + 22, 62, cx - 10, 66);
    ctx.lineTo(cx - 18, 76);
    ctx.quadraticCurveTo(cx - 32, 66, cx - 44, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "tita_lola") {
    // Soft graceful silver-streaked wave bangs + pearl earrings
    ctx.beginPath();
    ctx.moveTo(cx - 44, 88);
    ctx.bezierCurveTo(cx - 48, 38, cx + 48, 38, cx + 44, 88);
    ctx.quadraticCurveTo(cx + 26, 62, cx + 4, 66);
    ctx.quadraticCurveTo(cx - 24, 60, cx - 44, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pearl earrings
    ctx.fillStyle = "#fffbeb";
    ctx.beginPath();
    ctx.arc(cx - 41, 102, 5, 0, Math.PI * 2);
    ctx.arc(cx + 41, 102, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (archetype === "balikbayan") {
    // Stylish swept anime hair
    ctx.beginPath();
    ctx.moveTo(cx - 44, 84);
    ctx.bezierCurveTo(cx - 48, 34, cx + 48, 34, cx + 44, 84);
    ctx.quadraticCurveTo(cx + 28, 60, cx + 10, 72);
    ctx.quadraticCurveTo(cx - 14, 56, cx - 44, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Hair gloss arc (when no bandana covers it)
  if (archetype !== "jeepney_driver") {
    ctx.strokeStyle = s.hairShine;
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, 66, 25, Math.PI * 1.2, Math.PI * 1.8, false);
    ctx.stroke();
  }

  // Eyes & mouth
  drawAnimeEye(ctx, cx - 16, 91, s.irisTop, s.irisBot, mood, false);
  drawAnimeEye(ctx, cx + 16, 91, s.irisTop, s.irisBot, mood, true);
  drawAnimeMouth(ctx, cx, 111, mood);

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
