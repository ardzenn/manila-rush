import type Phaser from "phaser";
import type { DishId } from "../types/game";

export type DishQuality = "perfect" | "overcooked" | "burnt";

export const ANIME_INK = "#231815";

const TEX_SIZE = 160;
const DISH_IDS: DishId[] = [
  "tapsilog",
  "sagot_gulaman",
  "pork_adobo",
  "lumpiang_shanghai",
  "pancit_canton",
  "sinigang_na_baboy",
  "pork_bbq",
  "halo_halo",
];
const QUALITIES: DishQuality[] = ["perfect", "overcooked", "burnt"];

export function dishTextureKey(dishId: DishId, quality: DishQuality = "perfect"): string {
  return `anime_dish_${dishId}_${quality}`;
}

export function registerAnimeFoodTextures(scene: Phaser.Scene): void {
  for (const dishId of DISH_IDS) {
    for (const quality of QUALITIES) {
      const key = dishTextureKey(dishId, quality);
      if (scene.textures.exists(key)) continue;
      const tex = scene.textures.createCanvas(key, TEX_SIZE, TEX_SIZE);
      if (!tex) continue;
      const ctx = tex.getContext();
      drawAnimeDish(ctx, TEX_SIZE, dishId, quality);
      tex.refresh();
    }
  }
  if (!scene.textures.exists("anime_dirty_plate")) {
    const tex = scene.textures.createCanvas("anime_dirty_plate", TEX_SIZE, TEX_SIZE);
    if (tex) {
      drawDirtyPlate(tex.getContext(), TEX_SIZE);
      tex.refresh();
    }
  }
}

const dataUrlCache = new Map<string, string>();

export function renderDishDataUrl(dishId: DishId, quality: DishQuality = "perfect"): string {
  const key = `${dishId}:${quality}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = TEX_SIZE;
  canvas.height = TEX_SIZE;
  const ctx = canvas.getContext("2d");
  if (ctx) drawAnimeDish(ctx, TEX_SIZE, dishId, quality);
  const url = canvas.toDataURL("image/png");
  dataUrlCache.set(key, url);
  return url;
}

export function renderDirtyPlateDataUrl(): string {
  const cached = dataUrlCache.get("dirty_plate");
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = TEX_SIZE;
  canvas.height = TEX_SIZE;
  const ctx = canvas.getContext("2d");
  if (ctx) drawDirtyPlate(ctx, TEX_SIZE);
  const url = canvas.toDataURL("image/png");
  dataUrlCache.set("dirty_plate", url);
  return url;
}

function roundRectPath(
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

// Local 128-unit paths keep small ingredient silhouettes crisp at HUD size.
function paint(ctx: CanvasRenderingContext2D, path: string, color: string, outline = 0): void {
  const shape = new Path2D(path);
  ctx.save();
  ctx.fillStyle = color;
  ctx.fill(shape);
  if (outline) {
    ctx.lineJoin = "round";
    ctx.lineWidth = outline;
    ctx.strokeStyle = ANIME_INK;
    ctx.stroke(shape);
  }
  ctx.restore();
}

function drawGreens(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  paint(ctx, "M-10 2 Q-4 -9 10 -3 Q6 8 -10 2Z", "#198348", 1.9);
  paint(ctx, "M-9 1 Q-3 -8 9 -3 L-3 0Z", "#9eda3e");
  paint(ctx, "M-11 3 Q-3 -1 6 -2 Q-2 0 -10 4Z", "#ffef89");
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color = "#fffbeb"): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
  ctx.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
  ctx.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
  ctx.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSteam(ctx: CanvasRenderingContext2D, x: number, y: number, color = "rgba(255,252,245,0.82)"): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i += 1) {
    const ox = x + i * 16;
    const oy = y + Math.abs(i) * 4;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(ox - 6, oy - 8, ox + 6, oy - 16, ox - 2, oy - 24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCeramicPlate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rimColor = "#2563eb"
): void {
  // Drop shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.24)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, rx + 2, ry + 1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Visible foot under the rim
  ctx.fillStyle = "#bfa3a3";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, rx - 3, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outer plate
  ctx.fillStyle = "#fffaf0";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cel shadow crescent on lower-right rim
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 2, ry - 2, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#eadbc8";
  ctx.beginPath();
  ctx.ellipse(cx + 8, cy + 10, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fffdf8";
  ctx.beginPath();
  ctx.ellipse(cx - 2, cy - 3, rx - 7, ry - 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Fiesta blue/terracotta inner stripe
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 8, ry - 6, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRiceDome(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, garlic = false): void {
  ctx.save();
  ctx.fillStyle = garlic ? "#fef3c7" : "#fffdf9";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3;
  const dome = new Path2D();
  dome.arc(cx, cy, r, Math.PI, 0);
  dome.quadraticCurveTo(cx + r, cy + r * 0.42, cx, cy + r * 0.44);
  dome.quadraticCurveTo(cx - r, cy + r * 0.42, cx - r, cy);
  dome.closePath();
  ctx.fill(dome);

  ctx.save();
  ctx.clip(dome);
  ctx.fillStyle = garlic ? "#e5ae62" : "#ccb8c1";
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy + r * 0.44, r, r * 0.63, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = garlic ? "#ffdf98" : "#f2e2da";
  ctx.beginPath();
  ctx.ellipse(cx - 4, cy - 6, r, r * 0.77, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [x, y, tilt] of [[-14, -4, -1], [-7, 1, 0.6], [8, -11, 0.7], [12, -3, -0.5], [3, -6, 0.3], [-2, -15, -0.6]]) {
    ctx.fillStyle = "#fffdfa";
    ctx.beginPath();
    ctx.ellipse(cx + x, cy + y, 3.2, 1.4, tilt, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.stroke(dome);

  // Specular highlight
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.34, cy - r * 0.42, r * 0.28, r * 0.14, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Toasted garlic bits & scallions for sinangag
  if (garlic) {
    const bits = [
      [-8, -7, "#b45309"],
      [4, -10, "#92400e"],
      [-2, -2, "#15803d"],
      [9, -3, "#b45309"],
      [-10, 1, "#d97706"],
      [2, 4, "#16a34a"],
      [11, 4, "#92400e"],
    ] as const;
    for (const [bx, by, col] of bits) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx + bx, cy + by, 2.5, 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawAnimeDish(
  ctx: CanvasRenderingContext2D,
  size: number,
  dishId: DishId,
  quality: DishQuality = "perfect"
): void {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const scale = size / 128;
  ctx.scale(scale, scale);

  if (dishId === "halo_halo" && quality === "burnt") {
    drawMeltedHaloHalo(ctx);
    ctx.restore();
    return;
  }

  switch (dishId) {
    case "tapsilog":
      drawTapsilog(ctx);
      break;
    case "sagot_gulaman":
      drawSagotGulaman(ctx);
      break;
    case "pork_adobo":
      drawPorkAdobo(ctx);
      break;
    case "lumpiang_shanghai":
      drawLumpiangShanghai(ctx);
      break;
    case "pancit_canton":
      drawPancitCanton(ctx);
      break;
    case "sinigang_na_baboy":
      drawSinigang(ctx);
      break;
    case "pork_bbq":
      drawPorkBbq(ctx);
      break;
    case "halo_halo":
      drawHaloHalo(ctx);
      break;
  }

  if (quality === "perfect") {
    // Shokugeki-style anime food sparkles
    drawSparkle(ctx, 24, 30, 6, "#fef08a");
    drawSparkle(ctx, 104, 28, 4.5, "#ffffff");
  } else if (quality === "overcooked") {
    applyOvercookedOverlay(ctx);
  } else if (quality === "burnt") {
    applyBurntOverlay(ctx);
  }

  ctx.restore();
}

function drawTapsilog(ctx: CanvasRenderingContext2D): void {
  drawCeramicPlate(ctx, 64, 72, 52, 37, "#dc2626");

  // Garlic sinangag dome on left
  drawRiceDome(ctx, 43, 66, 21, true);

  // Glossy caramelized beef tapa slices (top-right / bottom-left)
  const slices = [
    { x: 64, y: 50, w: 30, h: 11, rot: -0.22 },
    { x: 74, y: 58, w: 32, h: 12, rot: -0.1 },
    { x: 68, y: 67, w: 28, h: 11, rot: 0.08 },
  ];
  for (const s of slices) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = "#6b2714";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -s.w / 2, -s.h / 2, s.w, s.h, 5);
    ctx.fill();
    ctx.stroke();
    // Cel glaze highlight
    ctx.fillStyle = "#9a3412";
    roundRectPath(ctx, -s.w / 2 + 3, -s.h / 2 + 2, s.w - 8, s.h * 0.48, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(255,244,214,0.75)";
    ctx.beginPath();
    ctx.ellipse(-4, -2, 6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawGreens(ctx, 50, 85, -0.7);
  // Tomato & cucumber garnish
  ctx.fillStyle = "#ef4444";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(38, 86, 10, 6.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fca5a5";
  ctx.beginPath();
  ctx.ellipse(37, 85, 5, 2.5, -0.25, 0, Math.PI * 2);
  ctx.fill();

  paint(ctx, "M32 87 Q36 80 42 84 L38 85 L36 89 L36 86Z", "#ffeb98");

  // Sunny-side-up itlog with crispy golden lace edge
  ctx.save();
  ctx.translate(78, 79);
  ctx.fillStyle = "#fef9c3";
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-20, -2);
  ctx.bezierCurveTo(-22, -14, -4, -18, 8, -14);
  ctx.bezierCurveTo(22, -12, 24, 4, 15, 11);
  ctx.bezierCurveTo(5, 16, -16, 14, -20, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 10.5, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Plump glossy yolk
  const yolkGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 10);
  yolkGrad.addColorStop(0, "#fde047");
  yolkGrad.addColorStop(0.65, "#f59e0b");
  yolkGrad.addColorStop(1, "#ea580c");
  ctx.fillStyle = yolkGrad;
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(1, -1, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Specular shine dots on yolk
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-2.5, -4, 3.2, 1.8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4, 2, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSteam(ctx, 56, 36);
}

function drawSagotGulaman(ctx: CanvasRenderingContext2D): void {
  // Shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.24)";
  ctx.beginPath();
  ctx.ellipse(64, 111, 28, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bendy striped straw
  ctx.save();
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(74, 52);
  ctx.lineTo(84, 20);
  ctx.lineTo(98, 16);
  ctx.stroke();

  ctx.strokeStyle = "#f43f5e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(74, 52);
  ctx.lineTo(84, 20);
  ctx.lineTo(98, 16);
  ctx.stroke();

  ctx.strokeStyle = "#fff7ed";
  ctx.lineWidth = 5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(74, 52);
  ctx.lineTo(84, 20);
  ctx.lineTo(98, 16);
  ctx.stroke();
  ctx.restore();

  // Tall frosted glass silhouette
  ctx.save();
  const glass = new Path2D("M39 36 H89 L83 106 Q64 113 45 106Z");

  // Amber arnibal syrup gradient
  const grad = ctx.createLinearGradient(0, 38, 0, 108);
  grad.addColorStop(0, "#fbbf24");
  grad.addColorStop(0.45, "#d97706");
  grad.addColorStop(1, "#78350f");
  ctx.fillStyle = grad;
  ctx.fill(glass);

  // Clip interior for ice, sago & gulaman
  ctx.save();
  ctx.clip(glass);

  // Cel right-side shadow inside glass
  ctx.fillStyle = "rgba(69, 26, 3, 0.34)";
  ctx.fillRect(68, 36, 26, 80);

  // Translucent ice cubes
  const cubes = [
    { x: 52, y: 50, rot: -0.18 },
    { x: 70, y: 54, rot: 0.22 },
    { x: 59, y: 65, rot: 0.08 },
  ];
  for (const c of cubes) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = "rgba(255, 251, 235, 0.58)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, -9, -8, 18, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Ruby & amber gulaman cubes
  const gulaman = [
    [48, 80, "#991b1b"],
    [60, 86, "#b91c1c"],
    [72, 82, "#7f1d1d"],
    [54, 94, "#92400e"],
    [69, 95, "#991b1b"],
  ] as const;
  for (const [gx, gy, col] of gulaman) {
    ctx.fillStyle = col;
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, gx - 5, gy - 5, 11, 10, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Glossy black sago pearls
  const pearls = [
    [49, 100], [58, 103], [66, 101], [76, 99],
    [52, 91], [65, 92], [75, 89], [46, 87],
  ];
  for (const [px, py] of pearls) {
    ctx.fillStyle = "#1c1917";
    ctx.beginPath();
    ctx.arc(px, py, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px - 1.4, py - 1.4, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  paint(ctx, "M82 44 L85 43 L81 94 L78 99Z", "#fff3b67a");
  paint(ctx, "M51 48 L58 46 L51 53Z M66 47 L75 49 L66 51Z", "#fffbe7");
  // Crisp vertical anime glass highlight
  ctx.fillStyle = "rgba(255,255,255,0.48)";
  roundRectPath(ctx, 45, 42, 7, 58, 3);
  ctx.fill();

  ctx.restore();

  // Glass outline & rim
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.6;
  ctx.stroke(glass);

  ctx.fillStyle = "rgba(254, 243, 199, 0.72)";
  ctx.beginPath();
  ctx.ellipse(64, 36, 25, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPorkAdobo(ctx: CanvasRenderingContext2D): void {
  drawCeramicPlate(ctx, 64, 72, 52, 37, "#b45309");

  // Glossy soy-vinegar sauce pool on right
  ctx.fillStyle = "#451a03";
  ctx.beginPath();
  ctx.ellipse(76, 74, 30, 20, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy white rice dome on left
  drawRiceDome(ctx, 42, 68, 22, false);

  // Braised mahogany pork belly chunks with cel glaze
  const chunks = [
    { x: 68, y: 58, rx: 12, ry: 9, rot: -0.2 },
    { x: 85, y: 65, rx: 13, ry: 9, rot: 0.25 },
    { x: 70, y: 74, rx: 13, ry: 9.5, rot: 0.1 },
    { x: 86, y: 80, rx: 11, ry: 8, rot: -0.15 },
  ];
  for (const ch of chunks) {
    ctx.save();
    ctx.translate(ch.x, ch.y);
    ctx.rotate(ch.rot);
    ctx.scale(ch.rx / 12, ch.ry / 9);
    paint(ctx, "M-12 -4 L-6 -10 L9 -8 Q13 -8 12 3 L7 9 L-9 8Z", "#772613", 2.4);
    paint(ctx, "M-11 -4 L-6 -9 L9 -7 L5 -2Z", "#ed842d");
    paint(ctx, "M-10 -2 L5 0 L11 -5 L11 -2 L6 3 L-9 1Z", "#ffc169");
    paint(ctx, "M-7 -5 L-4 -8 L3 -7 L-2 -5Z", "#fff4bd");
    paint(ctx, "M6 4 L11 0 L11 3 L6 8Z", "#421928");
    ctx.restore();
  }

  // Whole bay leaf (dahon ng laurel)
  ctx.save();
  ctx.translate(61, 86);
  ctx.rotate(-0.45);
  ctx.fillStyle = "#4d7c0f";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#a3e635";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.stroke();
  ctx.restore();

  // Golden garlic cloves & green onion
  ctx.fillStyle = "#fde68a";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(92, 54, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawSteam(ctx, 64, 34);
}

function drawLumpiangShanghai(ctx: CanvasRenderingContext2D): void {
  drawCeramicPlate(ctx, 64, 73, 52, 36, "#16a34a");

  // Banana leaf liner
  ctx.fillStyle = "#22c55e";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(60, 72, 40, 24, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  paint(ctx, "M22 81 L99 62 Q83 94 39 94Z", "#11704b");
  paint(ctx, "M29 83 L41 94 L37 85 L54 95 L48 83 L70 94 L55 77Z", "#71be39");

  // Stacked golden crispy lumpia rolls
  const rolls = [
    { x: 56, y: 81, rot: -0.18 },
    { x: 64, y: 71, rot: -0.14 },
    { x: 54, y: 61, rot: -0.22 },
    { x: 66, y: 53, rot: -0.08 },
  ];
  for (const r of rolls) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    // Roll body
    const grad = ctx.createLinearGradient(0, -8, 0, 8);
    grad.addColorStop(0, "#fde047");
    grad.addColorStop(0.5, "#f59e0b");
    grad.addColorStop(1, "#b45309");
    ctx.fillStyle = grad;
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.8;
    roundRectPath(ctx, -26, -7.5, 52, 15, 7);
    ctx.fill();
    ctx.stroke();

    // Crispy wrapper seam lines
    ctx.strokeStyle = "rgba(120, 53, 15, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-4, 6);
    ctx.moveTo(6, -6);
    ctx.lineTo(12, 6);
    ctx.stroke();

    paint(ctx, "M-23 1 L-9 5 L16 3 L14 6 H-18Z", "#ad410e");
    paint(ctx, "M-22 -2 L-20 -4 L-18 -2Z M5 0 L8 2 L4 2Z M12 -5 L16 -4 L14 -2Z", "#fff09b");
    // Savory meat & carrot cut-end filling
    ctx.fillStyle = "#92400e";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(23, 0, 4.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(23, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Crisp shine
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.beginPath();
    ctx.ellipse(-8, -3.8, 10, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sweet chili dipping sauce saucer
  ctx.save();
  ctx.translate(93, 84);
  ctx.fillStyle = "#fff7ed";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.ellipse(0, -1, 11, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.beginPath();
  ctx.ellipse(-4, -3, 3.5, 1.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPancitCanton(ctx: CanvasRenderingContext2D): void {
  drawCeramicPlate(ctx, 64, 74, 52, 36, "#ea580c");

  // Mound of glossy stir-fried golden noodles
  ctx.save();
  ctx.fillStyle = "#f59e0b";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(63, 66, 36, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cel shadow on lower mound
  ctx.fillStyle = "#d97706";
  ctx.beginPath();
  ctx.ellipse(65, 73, 32, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Intertwined loops catch the light on their upper edges.
  ctx.lineCap = "round";
  for (const strand of [
    "M31 63 C26 54 55 43 61 49 S86 44 93 60",
    "M29 67 C30 47 59 70 68 55 S103 71 92 75",
    "M32 70 C45 78 75 49 83 59 S93 80 79 82",
    "M39 77 C41 59 75 82 90 66",
    "M39 80 C62 94 63 67 84 79",
    "M48 84 Q81 93 88 73",
    "M35 64 C53 46 53 76 69 63 S89 59 92 65",
  ]) {
    const loop = new Path2D(strand);
    ctx.strokeStyle = "#8d3810";
    ctx.lineWidth = 6;
    ctx.stroke(loop);
    ctx.strokeStyle = "#ffd452";
    ctx.lineWidth = 3;
    ctx.stroke(loop);
  }
  paint(ctx, "M33 65 L47 71 L43 76 L31 68Z M69 73 L82 78 L79 82 L68 77Z M78 55 L91 52 L92 56 L78 59Z", "#f65b1a", 1.4);
  drawGreens(ctx, 44, 58, -0.4);
  drawGreens(ctx, 80, 65, 0.5);
  drawGreens(ctx, 56, 77, -0.2);

  // Curled pink-orange shrimp on top
  ctx.save();
  ctx.translate(64, 53);
  ctx.fillStyle = "#fb7185";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI * 0.85, Math.PI * 2.15, false);
  ctx.arc(2, 2, 5, Math.PI * 2.1, Math.PI * 0.9, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff1f2";
  ctx.beginPath();
  ctx.arc(-4, -5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Halved fresh green calamansi on rim
  ctx.save();
  ctx.translate(94, 82);
  ctx.fillStyle = "#15803d";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#bef264";
  ctx.beginPath();
  ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f7fee7";
  ctx.lineWidth = 1.2;
  for (let a = 0; a < 6; a += 1) {
    const rad = (a * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(rad) * 6.5, Math.sin(rad) * 6.5);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
  drawSteam(ctx, 64, 34);
}

function drawSinigang(ctx: CanvasRenderingContext2D): void {
  // Shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.25)";
  ctx.beginPath();
  ctx.ellipse(64, 99, 36, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  paint(ctx, "M44 90 H84 L81 98 Q64 103 47 98Z", "#793023", 3);
  // Deep earthenware/ceramic soup bowl
  ctx.fillStyle = "#c2410c";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(18, 56);
  ctx.bezierCurveTo(18, 106, 110, 106, 110, 56);
  ctx.closePath();
  ctx.fill();

  // Cel shading on bowl
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#9a3412";
  ctx.fillRect(68, 56, 46, 54);
  ctx.fillStyle = "#fb923c";
  ctx.fillRect(24, 62, 10, 32);
  ctx.restore();
  ctx.stroke();

  paint(ctx, "M23 70 Q62 97 105 70 Q66 104 23 70Z", "#ffca62");
  // Bowl rim
  ctx.fillStyle = "#fff7ed";
  ctx.beginPath();
  ctx.ellipse(64, 56, 46, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rich savory tamarind broth
  const broth = ctx.createRadialGradient(58, 50, 6, 64, 56, 40);
  broth.addColorStop(0, "#fde68a");
  broth.addColorStop(0.55, "#d97706");
  broth.addColorStop(1, "#92400e");
  ctx.fillStyle = broth;
  ctx.beginPath();
  ctx.ellipse(64, 57, 40, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tender pork chunks
  ctx.fillStyle = "#b45309";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.2;
  for (const [px, py] of [[48, 56], [70, 52]] as const) {
    roundRectPath(ctx, px - 9, py - 6, 18, 12, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Crisp white labanos (radish) slices
  ctx.fillStyle = "#f8fafc";
  for (const [rx, ry] of [[82, 58], [58, 64]] as const) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, 8, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Kangkong leaves & okra
  drawGreens(ctx, 36, 54, -0.55);
  drawGreens(ctx, 73, 64, 0.6);
  drawGreens(ctx, 55, 46, 0.16);
  paint(ctx, "M41 54 L55 53 L54 56 L43 57Z M65 50 L77 48 L76 52 L66 53Z", "#ffc184");

  // Bright red tomato wedge
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.ellipse(45, 64, 7.5, 4.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Broth oil shine rings
  ctx.strokeStyle = "rgba(255, 251, 235, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(54, 58, 4, 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(78, 51, 3, 1.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawSteam(ctx, 64, 30);
}

function drawPorkBbq(ctx: CanvasRenderingContext2D): void {
  // Banana leaf platter
  ctx.fillStyle = "rgba(35, 24, 21, 0.24)";
  ctx.beginPath();
  ctx.ellipse(64, 82, 50, 29, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#16a34a";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(64, 76, 49, 27, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Leaf veins
  ctx.strokeStyle = "#4ade80";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 80);
  ctx.lineTo(106, 72);
  ctx.stroke();

  paint(ctx, "M17 80 L111 71 Q95 105 49 100 Q25 95 17 80Z", "#0b6647");
  for (let x = 32; x <= 87; x += 11) {
    paint(ctx, `M${x} 78 l14 18 l-17 -15Z`, "#8ec84c");
  }
  // Two glossy glazed BBQ skewers
  for (const offset of [-13, 11]) {
    ctx.save();
    ctx.translate(62, 70 + offset);
    ctx.rotate(-0.34);

    // Bamboo stick
    ctx.fillStyle = "#fde68a";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -46, -2.5, 92, 5, 2);
    ctx.fill();
    ctx.stroke();

    // Glazed pork chunks along stick
    const xs = [-24, -10, 4, 18];
    for (let i = 0; i < xs.length; i += 1) {
      const mx = xs[i];
      ctx.save();
      ctx.translate(mx, 0);
      ctx.rotate(i % 2 ? 0.13 : -0.15);
      ctx.scale(1, i === 1 ? 1.2 : 1);
      ctx.translate(-mx, 0);
      const grad = ctx.createLinearGradient(0, -10, 0, 10);
      grad.addColorStop(0, i === 3 ? "#fbbf24" : "#dc2626");
      grad.addColorStop(0.55, "#991b1b");
      grad.addColorStop(1, "#450a0a");
      ctx.fillStyle = grad;
      ctx.strokeStyle = ANIME_INK;
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, mx - 8, -9, 16, 18, 5);
      ctx.fill();
      ctx.stroke();

      // Grill char stripes
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx - 4, -6);
      ctx.lineTo(mx + 2, 6);
      ctx.stroke();

      // Glossy banana-ketchup shine
      ctx.fillStyle = "rgba(255, 245, 225, 0.82)";
      ctx.beginPath();
      ctx.ellipse(mx - 2, -4.5, 4, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Tiny spiced vinegar saucer
  ctx.save();
  ctx.translate(97, 90);
  ctx.fillStyle = "#fff7ed";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.ellipse(0, -1, 8.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(2, -1, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSteam(ctx, 64, 34);
}

function drawHaloHalo(ctx: CanvasRenderingContext2D): void {
  // Shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.24)";
  ctx.beginPath();
  ctx.ellipse(64, 114, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Long parlor spoon sticking out right
  ctx.save();
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 7.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(74, 52);
  ctx.lineTo(94, 16);
  ctx.stroke();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(74, 52);
  ctx.lineTo(94, 16);
  ctx.stroke();
  ctx.restore();

  // Wafer stick sticking out left
  ctx.save();
  ctx.translate(42, 34);
  ctx.rotate(-0.48);
  ctx.fillStyle = "#f59e0b";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -4, -18, 8, 30, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Pedestal foot
  ctx.fillStyle = "#e0f2fe";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(64, 111, 21, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, 57, 98, 14, 13, 3);
  ctx.fill();
  ctx.stroke();

  // Tall flared sundae glass
  ctx.save();
  const glass = new Path2D("M35 48 H93 C91 86 80 102 64 102 C48 102 37 86 35 48Z");

  const glassGrad = ctx.createLinearGradient(0, 48, 0, 102);
  glassGrad.addColorStop(0, "#fdf4ff");
  glassGrad.addColorStop(0.35, "#f5d0fe");
  glassGrad.addColorStop(0.7, "#fbbf24");
  glassGrad.addColorStop(1, "#e11d48");
  ctx.fillStyle = glassGrad;
  ctx.fill(glass);

  // Colorful halo-halo layers clipped to glass
  ctx.save();
  ctx.clip(glass);
  // Sweet beans & kaong
  const bits = [
    [47, 88, "#be123c"], [58, 92, "#92400e"], [70, 90, "#15803d"], [78, 84, "#be123c"],
    [44, 76, "#f59e0b"], [56, 78, "#f43f5e"], [68, 77, "#22c55e"], [80, 74, "#eab308"],
    [48, 65, "#fffbeb"], [62, 66, "#c084fc"], [75, 65, "#fde047"],
  ] as const;
  for (const [bx, by, col] of bits) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glass specular highlight
  ctx.fillStyle = "rgba(255,255,255,0.52)";
  roundRectPath(ctx, 41, 52, 7, 40, 3);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.4;
  ctx.stroke(glass);
  ctx.restore();

  // Shaved ice snow mountain
  ctx.fillStyle = "#f0f9ff";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(35, 50);
  ctx.quadraticCurveTo(44, 24, 64, 21);
  ctx.quadraticCurveTo(84, 24, 93, 50);
  ctx.quadraticCurveTo(64, 57, 35, 50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  paint(ctx, "M37 49 Q45 44 52 47 T67 45 T89 46 L91 49 Q64 55 37 49Z", "#7dcde5");
  paint(ctx, "M46 34 Q49 39 47 44 Q51 47 53 41 T57 43 Q59 49 62 42 L66 35Z", "#aa57d4");

  // Vibrant purple ube halaya scoop on peak
  ctx.fillStyle = "#9333ea";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(58, 25, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c084fc";
  ctx.beginPath();
  ctx.ellipse(54, 21, 5.5, 3, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Golden leche flan slice perched beside ube
  ctx.save();
  ctx.translate(74, 34);
  ctx.rotate(0.2);
  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -11, -6, 22, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b45309";
  roundRectPath(ctx, -11, -6, 22, 4, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMeltedHaloHalo(ctx: CanvasRenderingContext2D): void {
  // Melted lavender-caramel puddle
  ctx.fillStyle = "rgba(192, 132, 252, 0.72)";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(64, 108, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glass with sunken soupy ube slush
  ctx.fillStyle = "#d8b4fe";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(39, 54);
  ctx.lineTo(89, 54);
  ctx.bezierCurveTo(86, 92, 76, 104, 64, 104);
  ctx.bezierCurveTo(52, 104, 42, 92, 39, 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Melted drips sliding down outside
  ctx.fillStyle = "#a855f7";
  ctx.beginPath();
  ctx.ellipse(46, 68, 4, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(78, 72, 3.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sad tilted spoon
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 72);
  ctx.lineTo(96, 48);
  ctx.stroke();

  // Anime melt sweatdrop badge
  ctx.fillStyle = "#38bdf8";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(98, 22);
  ctx.quadraticCurveTo(106, 34, 98, 38);
  ctx.quadraticCurveTo(90, 34, 98, 22);
  ctx.fill();
  ctx.stroke();
}

function applyOvercookedOverlay(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(154, 52, 18, 0.28)";
  ctx.beginPath();
  ctx.arc(64, 68, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  drawSteam(ctx, 64, 34, "rgba(120, 80, 60, 0.72)");
  ctx.restore();
}

function applyBurntOverlay(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(28, 25, 23, 0.74)";
  ctx.beginPath();
  ctx.ellipse(64, 72, 46, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalCompositeOperation = "source-over";
  // Cartoon anime purple-charcoal smoke puffs
  const puffs = [
    [48, 46, 13],
    [66, 38, 16],
    [82, 48, 12],
    [62, 24, 11],
  ];
  for (const [px, py, pr] of puffs) {
    ctx.fillStyle = "rgba(68, 56, 74, 0.88)";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Crisp X burnt mark
  ctx.strokeStyle = "#fca5a5";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(58, 33);
  ctx.lineTo(70, 45);
  ctx.moveTo(70, 33);
  ctx.lineTo(58, 45);
  ctx.stroke();
  ctx.restore();
}

export function drawDirtyPlate(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.scale(size / 128, size / 128);
  drawCeramicPlate(ctx, 64, 70, 48, 33, "#94a3b8");

  // Sauce smudges & crumbs
  ctx.fillStyle = "rgba(120, 53, 15, 0.55)";
  ctx.beginPath();
  ctx.ellipse(54, 68, 14, 7, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(76, 76, 9, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Crossed silver spoon & fork
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(38, 86);
  ctx.lineTo(88, 54);
  ctx.moveTo(42, 54);
  ctx.lineTo(86, 86);
  ctx.stroke();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(38, 86);
  ctx.lineTo(88, 54);
  ctx.moveTo(42, 54);
  ctx.lineTo(86, 86);
  ctx.stroke();
  ctx.restore();
}
