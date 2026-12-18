import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH, QUEUE_X } from "../scenes/layout";
import type { StationId } from "../types/game";
import { ANIME_INK } from "./animeFood";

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

export function registerAnimeEnvironmentTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists("anime_bg_carinderia")) {
    const tex = scene.textures.createCanvas("anime_bg_carinderia", GAME_WIDTH, GAME_HEIGHT);
    if (tex) {
      drawCarinderiaBackground(tex.getContext());
      tex.refresh();
    }
  }

  const stations: StationId[] = [
    "rice_cooker",
    "kawali",
    "kaldero",
    "ihawan",
    "drink_dessert_bar",
  ];
  for (const id of stations) {
    const key = `anime_station_${id}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, 216, 128);
    if (tex) {
      drawStationSprite(tex.getContext(), id);
      tex.refresh();
    }
  }

  if (!scene.textures.exists("anime_prop_counter")) {
    const tex = scene.textures.createCanvas("anime_prop_counter", 248, 100);
    if (tex) {
      drawServingCounter(tex.getContext());
      tex.refresh();
    }
  }

  if (!scene.textures.exists("anime_prop_basurahan")) {
    const tex = scene.textures.createCanvas("anime_prop_basurahan", 136, 100);
    if (tex) {
      drawBasurahan(tex.getContext());
      tex.refresh();
    }
  }

  for (const unlocked of [true, false]) {
    const key = unlocked ? "anime_table_open" : "anime_table_locked";
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, 224, 136);
    if (tex) {
      drawCarinderiaTable(tex.getContext(), unlocked);
      tex.refresh();
    }
  }
}

function drawCarinderiaBackground(ctx: CanvasRenderingContext2D): void {
  // 1. Warm Manila golden-hour sky & barangay street outside storefront (y: 0..108)
  const sky = ctx.createLinearGradient(0, 0, 0, 108);
  sky.addColorStop(0, "#38bdf8");
  sky.addColorStop(0.55, "#fde68a");
  sky.addColorStop(1, "#fdba74");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, 108);

  // Soft anime clouds
  ctx.fillStyle = "rgba(255, 251, 235, 0.85)";
  for (const [cx, cy, rx, ry] of [
    [160, 26, 56, 14],
    [430, 20, 68, 16],
    [880, 24, 62, 15],
    [1120, 28, 52, 13],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant pastel barangay houses & roofs
  const houses = [
    { x: 40, w: 120, h: 48, col: "#fca5a5", roof: "#b91c1c" },
    { x: 175, w: 110, h: 40, col: "#fde68a", roof: "#0369a1" },
    { x: 300, w: 135, h: 52, col: "#a7f3d0", roof: "#15803d" },
    { x: 840, w: 130, h: 46, col: "#fed7aa", roof: "#9a3412" },
    { x: 985, w: 125, h: 54, col: "#fbcfe8", roof: "#be185d" },
    { x: 1125, w: 120, h: 42, col: "#bae6fd", roof: "#1d4ed8" },
  ];
  for (const b of houses) {
    ctx.fillStyle = b.col;
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2;
    ctx.fillRect(b.x, 96 - b.h, b.w, b.h);
    ctx.strokeRect(b.x, 96 - b.h, b.w, b.h);
    // Corrugated Filipino roof
    ctx.fillStyle = b.roof;
    ctx.beginPath();
    ctx.moveTo(b.x - 8, 96 - b.h);
    ctx.lineTo(b.x + b.w / 2, 96 - b.h - 18);
    ctx.lineTo(b.x + b.w + 8, 96 - b.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Little capiz windows
    ctx.fillStyle = "#fffbeb";
    ctx.fillRect(b.x + 18, 96 - b.h + 12, 18, 16);
    ctx.fillRect(b.x + b.w - 36, 96 - b.h + 12, 18, 16);
  }

  // Stylized colorful Philippine Jeepney cruising past on the barangay street!
  ctx.save();
  ctx.translate(228, 62);
  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.6;
  roundRect(ctx, 0, 0, 148, 34, 8);
  ctx.fill();
  ctx.stroke();
  // Vibrant red & teal jeepney fiesta stripes
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(6, 17, 136, 7);
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(6, 24, 136, 5);
  // Windshield & side windows
  ctx.fillStyle = "#e0f2fe";
  roundRect(ctx, 10, 4, 28, 12, 3);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, 44, 4, 92, 11, 3);
  ctx.fill();
  ctx.stroke();
  // Chrome roof rack & wheels
  ctx.fillStyle = "#1c1917";
  ctx.beginPath();
  ctx.arc(32, 34, 8, 0, Math.PI * 2);
  ctx.arc(118, 34, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.arc(32, 34, 3.5, 0, Math.PI * 2);
  ctx.arc(118, 34, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Street curb
  ctx.fillStyle = "#a8a29e";
  ctx.fillRect(0, 96, GAME_WIDTH, 14);
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 96);
  ctx.lineTo(GAME_WIDTH, 96);
  ctx.stroke();

  // 2. Kitchen Floor — Warm sunlit Filipino baldosa ceramic tiles (y: 108..324)
  const tile = 40;
  for (let y = 108; y < 324; y += tile) {
    for (let x = 0; x < GAME_WIDTH; x += tile) {
      const alt = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0;
      ctx.fillStyle = alt ? "#fef3c7" : "#f5d0a9";
      ctx.fillRect(x, y, tile, tile);
      // Subtle ceramic grout + cel bevel
      ctx.strokeStyle = "rgba(146, 64, 14, 0.22)";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
      if (alt) {
        ctx.fillStyle = "rgba(234, 88, 12, 0.08)";
        ctx.beginPath();
        ctx.moveTo(x + tile / 2, y + 8);
        ctx.lineTo(x + tile - 8, y + tile / 2);
        ctx.lineTo(x + tile / 2, y + tile - 8);
        ctx.lineTo(x + 8, y + tile / 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // 3. Dining Floor — Warm sunlit Philippine narra wood planks (y: 324..720)
  ctx.fillStyle = "#d99b66";
  ctx.fillRect(0, 324, GAME_WIDTH, GAME_HEIGHT - 324);
  const plankH = 36;
  for (let y = 324; y < GAME_HEIGHT; y += plankH) {
    const row = Math.floor((y - 324) / plankH);
    ctx.fillStyle = row % 2 === 0 ? "#d6945d" : "#c9854f";
    ctx.fillRect(0, y, GAME_WIDTH, plankH);
    ctx.strokeStyle = "rgba(92, 45, 22, 0.26)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
    // Staggered plank seams
    const offset = (row % 3) * 85;
    for (let x = offset; x < GAME_WIDTH; x += 220) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + plankH);
      ctx.stroke();
    }
  }

  // Warm diagonal Manila afternoon sunbeams across the carinderia floor
  ctx.save();
  const beam = ctx.createLinearGradient(0, 108, 220, 480);
  beam.addColorStop(0, "rgba(255, 247, 214, 0.22)");
  beam.addColorStop(1, "rgba(255, 247, 214, 0)");
  ctx.fillStyle = beam;
  for (const bx of [80, 420, 820]) {
    ctx.beginPath();
    ctx.moveTo(bx, 108);
    ctx.lineTo(bx + 190, 108);
    ctx.lineTo(bx + 320, 560);
    ctx.lineTo(bx + 120, 560);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. Striped Filipino Carinderia Awning along top storefront (y: 88..112)
  const stripeW = 48;
  for (let i = 0; i < Math.ceil(GAME_WIDTH / stripeW); i += 1) {
    const sx = i * stripeW;
    ctx.fillStyle = i % 2 === 0 ? "#ea580c" : "#fff7ed";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx, 86);
    ctx.lineTo(sx + stripeW, 86);
    ctx.lineTo(sx + stripeW, 104);
    ctx.arc(sx + stripeW / 2, 104, stripeW / 2, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 5. Hand-painted Anime Carinderia Signboard at top center
  ctx.save();
  ctx.translate(GAME_WIDTH / 2, 114);
  ctx.fillStyle = "rgba(35, 24, 21, 0.28)";
  roundRect(ctx, -206, -15, 412, 36, 12);
  ctx.fill();

  const signGrad = ctx.createLinearGradient(0, -18, 0, 18);
  signGrad.addColorStop(0, "#dc2626");
  signGrad.addColorStop(1, "#991b1b");
  ctx.fillStyle = signGrad;
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.2;
  roundRect(ctx, -204, -18, 408, 34, 11);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 2;
  roundRect(ctx, -198, -13, 396, 24, 7);
  ctx.stroke();

  ctx.font = '800 17px "Fredoka", "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = ANIME_INK;
  ctx.strokeText("★ ALING NENA'S CARINDERIA • MASARAP! ★", 0, -1);
  ctx.fillStyle = "#fef08a";
  ctx.fillText("★ ALING NENA'S CARINDERIA • MASARAP! ★", 0, -1);
  ctx.restore();

  // 6. Kitchen / Dining Wooden Counter Divider Rail (y: 314)
  ctx.fillStyle = "rgba(35, 24, 21, 0.22)";
  ctx.fillRect(14, 322, GAME_WIDTH - 28, 10);
  const railGrad = ctx.createLinearGradient(0, 310, 0, 326);
  railGrad.addColorStop(0, "#b45309");
  railGrad.addColorStop(1, "#78350f");
  ctx.fillStyle = railGrad;
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3;
  roundRect(ctx, 16, 310, GAME_WIDTH - 32, 16, 6);
  ctx.fill();
  ctx.stroke();

  // 7. Potted Tropical Palmera Plants & Bougainvillea accents at corners
  for (const px of [44, GAME_WIDTH - 44]) {
    drawTropicalPlant(ctx, px, 152);
    drawTropicalPlant(ctx, px, 672);
  }

  // 8. Entry Queue Welcome Mat ("TULOY PO KAYO!") & Stanchion
  ctx.save();
  ctx.translate(QUEUE_X, 344);
  ctx.fillStyle = "#9a3412";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3;
  roundRect(ctx, -68, -18, 136, 34, 9);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 2;
  roundRect(ctx, -62, -13, 124, 24, 6);
  ctx.stroke();
  ctx.font = '800 12px "Fredoka", "Trebuchet MS", sans-serif';
  ctx.fillStyle = "#fef08a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TULOY PO KAYO!", 0, -1);
  ctx.restore();

  // Queue lane rug
  ctx.fillStyle = "rgba(255, 248, 235, 0.22)";
  ctx.strokeStyle = "rgba(180, 83, 9, 0.45)";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 6]);
  roundRect(ctx, QUEUE_X - 74, 368, 148, 276, 16);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTropicalPlant(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  // Terracotta pot
  ctx.fillStyle = "#c2410c";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 6, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Palm fronds
  const angles = [-2.4, -1.7, -0.9, -0.2, 0.5, 1.3, 2.2];
  for (const a of angles) {
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = a % 2 === 0 ? "#16a34a" : "#22c55e";
    ctx.beginPath();
    ctx.ellipse(16, 0, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Bougainvillea magenta flower buds
  ctx.fillStyle = "#ec4899";
  ctx.beginPath();
  ctx.arc(-6, -4, 4.5, 0, Math.PI * 2);
  ctx.arc(7, 3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStationSprite(ctx: CanvasRenderingContext2D, id: StationId): void {
  ctx.clearRect(0, 0, 216, 128);
  const w = 200;
  const h = 112;
  const ox = 8;
  const oy = 8;

  // Cel drop shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.28)";
  roundRect(ctx, ox + 3, oy + 6, w, h, 14);
  ctx.fill();

  // Warm stainless/tiled station counter body
  const baseGrad = ctx.createLinearGradient(0, oy, 0, oy + h);
  baseGrad.addColorStop(0, "#fff8eb");
  baseGrad.addColorStop(1, "#e7d5be");
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.4;
  roundRect(ctx, ox, oy, w, h, 14);
  ctx.fill();
  ctx.stroke();

  // Colored top accent bar per station
  const barColors: Record<StationId, string> = {
    rice_cooker: "#f59e0b",
    kawali: "#ea580c",
    kaldero: "#b45309",
    ihawan: "#dc2626",
    drink_dessert_bar: "#0284c7",
  };
  ctx.fillStyle = barColors[id];
  roundRect(ctx, ox + 4, oy + 4, w - 8, 28, 10);
  ctx.fill();
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Station-specific cel-shaded kitchen equipment artwork on left & right margins
  ctx.save();
  if (id === "rice_cooker") {
    // Classic Filipino cream & floral rice cooker on left
    ctx.translate(ox + 34, oy + 66);
    ctx.fillStyle = "#fffbeb";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.8;
    roundRect(ctx, -20, -18, 40, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fb923c";
    ctx.fillRect(-19, -4, 38, 10);
    // Chrome lid & handle
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.ellipse(0, -18, 19, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Warm/Cook indicator LED
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(0, 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "kawali") {
    // Sizzling black cast-iron kawali wok with flame ring
    ctx.translate(ox + 34, oy + 66);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(0, 2, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#292524";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#44403c";
    ctx.beginPath();
    ctx.arc(-4, -4, 10, 0, Math.PI * 2);
    ctx.fill();
    // Wok ear handles
    ctx.fillStyle = "#57534e";
    roundRect(ctx, -25, -4, 7, 8, 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 18, -4, 7, 8, 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === "kaldero") {
    // Brushed aluminum Filipino kaldero pot
    ctx.translate(ox + 34, oy + 66);
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.arc(-4, -4, 12, 0, Math.PI * 2);
    ctx.fill();
    // Lid knob
    ctx.fillStyle = "#1c1917";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "ihawan") {
    // Street-style charcoal grill with glowing red embers & grate
    ctx.translate(ox + 34, oy + 66);
    ctx.fillStyle = "#450a0a";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.8;
    roundRect(ctx, -22, -16, 44, 32, 6);
    ctx.fill();
    ctx.stroke();
    // Glowing embers
    ctx.fillStyle = "#f97316";
    for (const [ex, ey] of [[-10, -4], [0, 4], [11, -3], [-6, 7], [8, 6]] as const) {
      ctx.beginPath();
      ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wire grill bars
    ctx.strokeStyle = "#d6d3d1";
    ctx.lineWidth = 2;
    for (let gy = -10; gy <= 10; gy += 5) {
      ctx.beginPath();
      ctx.moveTo(-20, gy);
      ctx.lineTo(20, gy);
      ctx.stroke();
    }
  } else if (id === "drink_dessert_bar") {
    // Glowing amber palamig dispenser + icy blue halo-halo shaver
    ctx.translate(ox + 34, oy + 66);
    ctx.fillStyle = "#f59e0b";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.6;
    roundRect(ctx, -20, -18, 20, 34, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    roundRect(ctx, 4, -14, 18, 30, 5);
    ctx.fill();
    ctx.stroke();
    // Gloss streaks
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(-16, -13, 4, 22);
    ctx.fillRect(8, -9, 4, 18);
  }
  ctx.restore();
}

function drawServingCounter(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, 248, 100);
  const ox = 9;
  const oy = 8;
  const w = 230;
  const h = 84;

  // Shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.25)";
  roundRect(ctx, ox + 3, oy + 5, w, h, 14);
  ctx.fill();

  // Warm mahogany & glass turo-turo counter
  ctx.fillStyle = "#fef3c7";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.4;
  roundRect(ctx, ox, oy, w, h, 14);
  ctx.fill();
  ctx.stroke();

  // Turo-turo glass display sheen
  const glass = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  glass.addColorStop(0, "rgba(186, 230, 253, 0.45)");
  glass.addColorStop(0.5, "rgba(255, 255, 255, 0.25)");
  glass.addColorStop(1, "rgba(251, 191, 36, 0.2)");
  ctx.fillStyle = glass;
  roundRect(ctx, ox + 6, oy + 24, w - 12, h - 30, 8);
  ctx.fill();

  // Top amber header strip
  ctx.fillStyle = "#f59e0b";
  roundRect(ctx, ox + 4, oy + 4, w - 8, 22, 8);
  ctx.fill();
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

function drawBasurahan(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, 136, 100);
  const ox = 8;
  const oy = 8;
  const w = 120;
  const h = 84;

  ctx.fillStyle = "rgba(35, 24, 21, 0.25)";
  roundRect(ctx, ox + 3, oy + 5, w, h, 14);
  ctx.fill();

  ctx.fillStyle = "#fee2e2";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.4;
  roundRect(ctx, ox, oy, w, h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#dc2626";
  roundRect(ctx, ox + 4, oy + 4, w - 8, 24, 9);
  ctx.fill();
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

function drawCarinderiaTable(ctx: CanvasRenderingContext2D, unlocked: boolean): void {
  ctx.clearRect(0, 0, 224, 136);
  const cx = 112;
  const cy = 68;
  const tw = 186;
  const th = 98;

  // Classic Filipino plastic monoblock chairs on left & right!
  const chairCol = unlocked ? "#38bdf8" : "#78716c";
  const chairDark = unlocked ? "#0284c7" : "#57534e";
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + dir * 94, cy + 4);
    ctx.fillStyle = chairCol;
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2.8;
    roundRect(ctx, -14, -22, 28, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = chairDark;
    roundRect(ctx, dir < 0 ? -14 : 6, -20, 8, 40, 4);
    ctx.fill();
    ctx.restore();
  }

  // Table drop shadow
  ctx.fillStyle = "rgba(35, 24, 21, 0.28)";
  roundRect(ctx, cx - tw / 2 + 4, cy - th / 2 + 7, tw, th, 16);
  ctx.fill();

  // Table surface
  ctx.fillStyle = unlocked ? "#fff7ed" : "#44403c";
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.6;
  roundRect(ctx, cx - tw / 2, cy - th / 2, tw, th, 16);
  ctx.fill();

  // Iconic red-and-cream Filipino carinderia vinyl-checkered tablecloth (mantel)!
  ctx.save();
  roundRect(ctx, cx - tw / 2 + 3, cy - th / 2 + 3, tw - 6, th - 6, 13);
  ctx.clip();
  const cell = 18;
  for (let y = cy - th / 2; y < cy + th / 2; y += cell) {
    for (let x = cx - tw / 2; x < cx + tw / 2; x += cell) {
      const alt = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0;
      if (!unlocked) {
        ctx.fillStyle = alt ? "#57534e" : "#44403c";
      } else {
        ctx.fillStyle = alt ? "#fff8eb" : "#f97316";
      }
      ctx.fillRect(x, y, cell, cell);
    }
  }
  // Soft cream center runner so plates & labels pop crisply
  ctx.fillStyle = unlocked ? "rgba(255, 250, 240, 0.86)" : "rgba(41, 37, 36, 0.78)";
  roundRect(ctx, cx - 72, cy - 30, 144, 60, 10);
  ctx.fill();
  ctx.restore();

  // Crisp ink border
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 3.6;
  roundRect(ctx, cx - tw / 2, cy - th / 2, tw, th, 16);
  ctx.stroke();

  // Little condiment caddies (toyo & suka bottles) in top-right corner of unlocked tables
  if (unlocked) {
    ctx.fillStyle = "#451a03";
    ctx.strokeStyle = ANIME_INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 68, cy - 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(cx + 55, cy - 26, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
