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

  drawNarraFloor(ctx);
  drawAfternoonLight(ctx);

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
  ctx.strokeText("★ ALING NENA'S CARINDERIA • MASARAP! ★", 0, -1, 374);
  ctx.fillStyle = "#fef08a";
  ctx.fillText("★ ALING NENA'S CARINDERIA • MASARAP! ★", 0, -1, 374);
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
    drawTropicalPlant(ctx, px === 44 ? 23 : GAME_WIDTH - 29, 278);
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

function drawNarraFloor(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const shades = ["#ca805b", "#ce855c", "#d49162", "#cc8055", "#d18857"];
  const height = 36;
  for (let row = 0, y = 324; y < GAME_HEIGHT; row++, y += height) {
    const offset = (row % 3) * 76;
    for (let x = offset - 228, i = 0; x < GAME_WIDTH; x += 228, i++) {
      const seed = row * 17 + i * 29;
      ctx.fillStyle = shades[seed % shades.length];
      ctx.fillRect(x, y, 228, height);
      ctx.fillStyle = "#642e3960";
      ctx.fillRect(x, y, 228, 2);
      ctx.fillRect(x, y + 2, 2, height - 2);
      ctx.fillStyle = "#ffe3a948";
      ctx.fillRect(x + 2, y + 2, 226, 2);
      ctx.fillRect(x + 2, y + 4, 2, height - 5);

      // Taper the grain toward a knot. Keep it quiet underneath the orders.
      const knot = 46 + (seed * 13) % 124;
      for (let n = -1; n <= 1; n++) {
        const v = y + 18 + n * 6;
        const bend = n * 12 + (seed % 7) - 3;
        ctx.fillStyle = n === 0 ? "#ffdb922e" : "#7f36301c";
        ctx.beginPath();
        ctx.moveTo(x + 8, v);
        ctx.bezierCurveTo(x + knot, v + bend, x + knot, v + bend, x + 220, v);
        ctx.bezierCurveTo(x + knot, v + bend + 3, x + knot, v + bend + 3, x + 8, v);
        ctx.fill();
      }
      if (seed % 3 === 0) {
        ctx.fillStyle = "#68312929";
        ctx.beginPath();
        ctx.ellipse(x + knot, y + 19, 11, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawAfternoonLight(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const shade = ctx.createRadialGradient(550, 362, 150, 550, 362, 760);
  shade.addColorStop(0, "#52294200");
  shade.addColorStop(0.68, "#52294222");
  shade.addColorStop(1, "#321d41a6");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 108, GAME_WIDTH, GAME_HEIGHT - 108);

  // Window mullions interrupt the sunlight. The stripes fade into the dining room.
  const light = ctx.createLinearGradient(0, 113, 0, GAME_HEIGHT);
  light.addColorStop(0, "#ffefaa26");
  light.addColorStop(0.48, "#ffe7a855");
  light.addColorStop(1, "#ffe4ab0a");
  ctx.fillStyle = light;
  for (const start of [-240, 145, 545, 945]) {
    for (const dx of [0, 132]) {
      const x = start + dx;
      ctx.beginPath();
      ctx.moveTo(x, 108);
      ctx.lineTo(x + 110, 108);
      ctx.lineTo(x + 436, GAME_HEIGHT);
      ctx.lineTo(x + 302, GAME_HEIGHT);
      ctx.fill();
    }
  }

  const shadow = ctx.createLinearGradient(0, 325, 0, 355);
  shadow.addColorStop(0, "#57203275");
  shadow.addColorStop(1, "#57203200");
  ctx.fillStyle = shadow;
  ctx.fillRect(16, 325, GAME_WIDTH - 32, 30);
  ctx.restore();
}

function drawTropicalPlant(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#45223959";
  ctx.beginPath();
  ctx.ellipse(8, 17, 27, 14, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = "#ba4a32";
  ctx.beginPath();
  ctx.ellipse(0, 7, 19, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#733538";
  ctx.beginPath();
  ctx.ellipse(0, 2, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffbb78";
  ctx.stroke();

  // Split-tone leaves grow in two whorls from the lip of the clay pot.
  ctx.strokeStyle = "#18312e";
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 13; i++) {
    ctx.save();
    ctx.rotate(i * 2.4);
    const length = i < 8 ? 32 + (i * 5) % 11 : 21;
    ctx.fillStyle = i < 8 ? "#18665a" : "#368446";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(10, -12, 19, -11, length, -3);
    ctx.bezierCurveTo(length - 14, 0, 14, 16, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = i < 8 ? "#51a466" : "#9dc949";
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.quadraticCurveTo(14, -14, length - 3, -3);
    ctx.quadraticCurveTo(16, -5, 2, -1);
    ctx.fill();
    ctx.restore();
  }
  for (const [fx, fy] of [[-9, -9], [5, -4], [-3, 7]]) {
    ctx.save();
    ctx.translate(fx, fy);
    for (const pink of ["#ef3a6a", "#ff7491", "#bc285d"]) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillStyle = pink;
      ctx.beginPath();
      ctx.ellipse(3, 0, 5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff5b2";
    ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.restore();
  }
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
  const enamel = ctx.createLinearGradient(0, oy + 4, 0, oy + 32);
  enamel.addColorStop(0, "#ffd396");
  enamel.addColorStop(0.15, barColors[id]);
  enamel.addColorStop(0.82, barColors[id]);
  enamel.addColorStop(1, "#713441");
  ctx.fillStyle = enamel;
  roundRect(ctx, ox + 4, oy + 4, w - 8, 28, 10);
  ctx.fill();
  ctx.strokeStyle = ANIME_INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Recessed appliance well and enamel rivets.
  ctx.fillStyle = "#6a433d33";
  roundRect(ctx, ox + 5, oy + 37, 58, 62, 14);
  ctx.fill();
  ctx.fillStyle = "#fff8e8";
  roundRect(ctx, ox + 6, oy + 40, 56, 59, 13);
  ctx.fill();
  ctx.fillStyle = "#70433242";
  ctx.beginPath();
  ctx.ellipse(ox + 36, oy + 83, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const x of [ox + 16, ox + w - 16]) {
    ctx.fillStyle = "#fff4b6";
    ctx.beginPath();
    ctx.arc(x, oy + 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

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
    ctx.fillStyle = "#463347";
    roundRect(ctx, -8, -25, 16, 6, 3);
    ctx.fill();
    for (const x of [-12, 12]) {
      ctx.fillStyle = "#fff7db";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x + Math.cos(i * Math.PI / 2) * 2, 1 + Math.sin(i * Math.PI / 2) * 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#d9394a";
      ctx.fillRect(x - 1, 0, 2, 2);
    }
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
    ctx.strokeStyle = "#79869d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#403140";
    for (const x of [-26, 19]) {
      roundRect(ctx, x, -6, 7, 12, 3);
      ctx.fill();
    }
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
    ctx.fillStyle = "#642b38";
    for (const [x, y] of [[-14, 9], [-6, 4], [-8, 11], [-15, 1]]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#e2f9ff";
    ctx.fillRect(9, 4, 6, 7);
    ctx.fillRect(15, -3, 5, 6);
    ctx.fillStyle = "#432e3b";
    roundRect(ctx, -21, -21, 22, 6, 3);
    ctx.fill();
    roundRect(ctx, 3, -17, 20, 6, 3);
    ctx.fill();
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
  // Separate warp and weft stripes create deeper red at each intersection.
  const cell = 13;
  ctx.fillStyle = unlocked ? "#ce343a85" : "#d4ccc22c";
  for (let x = cx - 6; x < cx + tw / 2; x += cell * 2) {
    ctx.fillRect(x, cy - th / 2, cell, th);
    if (x > cx) ctx.fillRect(2 * cx - x - cell, cy - th / 2, cell, th);
  }
  for (let y = cy - 45; y < cy + th / 2; y += cell * 2) {
    ctx.fillRect(cx - tw / 2, y, tw, cell);
  }
  const fold = ctx.createLinearGradient(0, cy - 49, 0, cy + 49);
  fold.addColorStop(0, "#ffffff55");
  fold.addColorStop(0.17, "#ffffff00");
  fold.addColorStop(0.85, "#450b2100");
  fold.addColorStop(1, "#450b2199");
  ctx.fillStyle = fold;
  ctx.fillRect(cx - tw / 2, cy - th / 2, tw, th);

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
    ctx.save();
    ctx.translate(cx + 65, cy - 28);
    ctx.fillStyle = "#562b30";
    roundRect(ctx, -17, 0, 34, 12, 4);
    ctx.fill();
    for (const x of [-7, 7]) {
      ctx.fillStyle = x > 0 ? "#602b27" : "#ffe7a3";
      ctx.lineWidth = 1.8;
      roundRect(ctx, x - 5, -8, 10, 17, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = x > 0 ? "#f44936" : "#4d9c94";
      roundRect(ctx, x - 3.5, -13, 7, 5, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff8e9";
      ctx.fillRect(x - 3, -4, 2, 4);
      ctx.fillRect(x - 4, 1, 8, 4);
    }
    ctx.restore();
  }
}
