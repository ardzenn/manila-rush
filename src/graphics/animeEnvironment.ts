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

  if (!scene.textures.exists("anime_jeepney")) {
    const tex = scene.textures.createCanvas("anime_jeepney", 236, 64);
    if (tex) {
      drawJeepney(tex.getContext());
      tex.refresh();
    }
  }
  if (!scene.textures.exists("anime_route_board")) {
    const tex = scene.textures.createCanvas("anime_route_board", 508, 60);
    if (tex) {
      drawRouteBoard(tex.getContext());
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

const navy = "#142742";

function paint(ctx: CanvasRenderingContext2D, path: string, color: string, edge = 0): void {
  const shape = new Path2D(path);
  ctx.fillStyle = color;
  ctx.fill(shape);
  if (edge) {
    ctx.strokeStyle = navy;
    ctx.lineWidth = edge;
    ctx.stroke(shape);
  }
}

function drawJeepney(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(10, 6);
  ctx.lineJoin = "round";
  paint(ctx, "M-8 46 Q72 41 223 46 L198 53 H4Z", "#182545a6");
  paint(ctx, "M0 40 V25 L8 21 H34 L45 3 H198 L204 38 L197 44 H4Z", "#f43c52", 3);
  paint(ctx, "M-2 30 H203 V39 H-2Z", "#ffc637");
  paint(ctx, "M0 36 L44 31 L55 35 L76 27 L85 32 L108 26 H202 V39 H0Z", "#10b3b3");
  paint(ctx, "M4 23 H33 L43 3 H199 V24 H40 L36 27 H5Z", "#d5eff4", 1.5);
  paint(ctx, "M38 20 L46 6 H71 V20Z", "#244866", 1.5);
  paint(ctx, "M49 7 H57 L44 19 H41Z", "#86d7ec");
  for (let x = 78; x < 190; x += 19) {
    ctx.fillStyle = navy;
    ctx.fillRect(x, 6, 16, 14);
    ctx.fillStyle = "#3888ab";
    ctx.fillRect(x + 1, 7, 14, 6);
    ctx.fillStyle = "#b2e1ed";
    ctx.fillRect(x + 1, 12, 14, 1);
  }
  paint(ctx, "M29 4 L39 -3 H197 L207 4Z", "#ffcb31", 2);
  paint(ctx, "M1 24 H8 V40 H1Z M-5 40 H13 V44 H-5Z M190 39 H209 V43 H190Z", "#ebf9ff", 1.5);
  paint(ctx, "M61 28 H151 L145 37 H55Z", "#ffe659", 1.4);
  ctx.fillStyle = navy;
  ctx.font = "900 8px sans-serif";
  ctx.fillText("QUIAPO   •   CUBAO", 63, 35, 81);
  for (const x of [28, 172]) {
    ctx.fillStyle = navy;
    ctx.beginPath();
    ctx.arc(x, 43, 14, Math.PI, 2 * Math.PI);
    ctx.fill();
    for (const [r, color] of [[11, navy], [7, "#e2f9fd"], [4, "#516483"]] as const) {
      ctx.beginPath();
      ctx.arc(x, 43, r, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStreet(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const sky = ctx.createLinearGradient(0, 25, 0, 103);
  sky.addColorStop(0, "#0ea4e4");
  sky.addColorStop(0.58, "#7ee9ff");
  sky.addColorStop(1, "#ffe499");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, 110);
  for (let i = 0; i < 58; i++) {
    const x = 23 * i;
    const y = 34 + (i * 43) % 53;
    ctx.fillStyle = i % 3 === 0 ? "#5aa8cd" : "#73bedc";
    ctx.fillRect(x, y, 21, 100 - y);
    ctx.fillStyle = "#e0feff7d";
    ctx.fillRect(x, y, 4, 100 - y);
    for (let k = y + 4; k < 90; k += 6) ctx.fillRect(x + 7, k, 12, 2);
  }
  // The railway tracks sit behind the storefronts.
  ctx.fillStyle = "#41668a";
  ctx.fillRect(0, 85, GAME_WIDTH, 9);
  ctx.fillStyle = "#233b61";
  for (let x = 0; x < GAME_WIDTH; x += 100) ctx.fillRect(x, 93, 14, 13);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(593 + i * 109, 59);
    paint(ctx, "M1 25 V5 Q1 1 7 1 H93 Q100 1 107 19 V25Z", "#e9fbff", 1.6);
    paint(ctx, "M2 18 H106 V23 H2Z", "#2c75cf");
    paint(ctx, "M2 16 H105 V19 H2Z", "#ffb315");
    ctx.fillStyle = "#163757";
    for (let x = 6; x < 95; x += 14) ctx.fillRect(x, 6, 11, 9);
    ctx.restore();
  }

  for (const [x, name, color] of [[-28, "TINAPAY", "#e84250"], [81, "SUKI", "#127e9f"],
    [344, "PANDESAL", "#137485"], [1040, "TINDÁHAN", "#c92c54"], [1150, "BAYANI", "#146da8"]] as const) {
    ctx.save();
    ctx.translate(x, 55);
    paint(ctx, "M0 0 H110 V49 H0Z", "#ffd5a0", 2);
    paint(ctx, "M6 22 H104 V49 H6Z", "#213452");
    paint(ctx, "M-4 3 H112 V18 H-4Z", color, 2);
    ctx.font = "900 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff7c8";
    ctx.fillText(name, 54, 15);
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = i % 2 ? color : "#fff7c8";
      ctx.fillRect(-1 + i * 10, 19, 10, 8);
      ctx.fillStyle = i % 2 ? "#ec6e54" : "#ffe274";
      ctx.fillRect(11 + i * 8, 35 + i % 3, 5, 8);
    }
    ctx.restore();
  }
  ctx.fillStyle = "#465978";
  ctx.fillRect(0, 104, GAME_WIDTH, 24);
  ctx.fillStyle = "#fff1b0";
  for (let x = 0; x < GAME_WIDTH; x += 109) ctx.fillRect(x, 114, 53, 3);

  for (const x of [111, 462, 813, 1164]) {
    ctx.fillStyle = navy;
    ctx.fillRect(x, 16, 6, 91);
    ctx.fillRect(x - 13, 34, 32, 4);
    ctx.fillRect(x - 7, 48, 11, 18);
    ctx.strokeStyle = navy;
    for (const sag of [37, 45, 61]) {
      ctx.lineWidth = sag === 45 ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(x - 350, 32);
      ctx.quadraticCurveTo(x - 177, sag + 57, x, 32);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Use one street texture across the route. Only the light over the distant
// buildings changes, keeping gameplay colors and the foreground sign intact.
export function addStreetTraffic(scene: Phaser.Scene, day: number): void {
  const lights = [
    [0xffb136, 0.09],
    [0xff8252, 0.16],
    [0x233969, 0.31],
    [0xf68850, 0.21],
    [0xa643ae, 0.15],
  ] as const;
  const [color, alpha] = lights[(day - 1) % lights.length];
  scene.add.rectangle(0, 0, GAME_WIDTH, 124, color, alpha).setOrigin(0).setDepth(1);
  const jeepney = scene.add.image(135, 59, "anime_jeepney").setOrigin(0).setDepth(2);
  scene.add.image(GAME_WIDTH / 2, 104, "anime_route_board").setDepth(3);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Start at the curb, then loop only once both bumpers are offscreen.
  const distance = GAME_WIDTH + jeepney.width;
  const start = GAME_WIDTH - jeepney.x;
  scene.tweens.addCounter({
    from: start,
    to: start + distance,
    duration: 16000,
    repeat: -1,
    onUpdate: (tween) => {
      jeepney.x = GAME_WIDTH - ((tween.getValue() ?? start) % distance);
    },
  });
}

function drawRouteBoard(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // A hand-lettered route board in the shape of a jeepney grille.
  ctx.translate(254, 30);
  ctx.lineJoin = "round";
  paint(ctx, "M-250 -12 H250 L231 13 H-231Z", "#ffc331", 3);
  paint(ctx, "M-224 -11 H224 L192 21 H-192Z", "#f15944", 3);
  paint(ctx, "M-200 -13 Q0 -38 200 -13 L186 22 H-186Z", navy, 3);
  paint(ctx, "M-194 -10 Q0 -34 194 -10 L182 18 H-182Z", "#008899");
  paint(ctx, "M-189 -8 Q0 -31 189 -8 L179 15 H-179Z", "#142d49");
  ctx.textAlign = "center";
  ctx.font = 'italic 900 23px "Fredoka", sans-serif';
  ctx.fillStyle = "#ff5743";
  ctx.fillText("ALING NENA’S CARINDERIA", 1, 10, 311);
  ctx.fillStyle = "#fff6cf";
  ctx.fillText("ALING NENA’S CARINDERIA", 0, 8, 311);
  for (const x of [-169, 169]) {
    ctx.fillStyle = "#ffdf48";
    ctx.fillText("★", x, 8, 18);
  }
  ctx.restore();
}

function drawCarinderiaBackground(ctx: CanvasRenderingContext2D): void {
  drawStreet(ctx);
  ctx.save();
  ctx.fillStyle = "#145064";
  ctx.fillRect(0, 124, GAME_WIDTH, 202);
  for (let y = 128; y < 316; y += 24) {
    for (let x = -24 * ((y - 128) / 24 % 2); x < GAME_WIDTH; x += 48) {
      ctx.fillStyle = "#238491";
      ctx.fillRect(x, y, 46, 22);
      ctx.fillStyle = "#62b8b2";
      ctx.fillRect(x, y, 46, 2);
    }
  }
  drawDiningFloor(ctx);
  drawAfternoonLight(ctx);

  // Ribbed metal serving ledge and brass nosing.
  ctx.fillStyle = navy;
  ctx.fillRect(0, 307, GAME_WIDTH, 20);
  ctx.fillStyle = "#a6cccf";
  ctx.fillRect(0, 310, GAME_WIDTH, 10);
  ctx.fillStyle = "#fbce55";
  ctx.fillRect(0, 321, GAME_WIDTH, 3);
  ctx.fillStyle = "#547996";
  for (let x = 0; x < GAME_WIDTH; x += 14) ctx.fillRect(x, 312, 10, 5);

  ctx.translate(QUEUE_X, 344);
  paint(ctx, "M-80 0 L-66 -16 H65 L80 0 L65 16 H-66Z", "#ed454a", 3);
  ctx.font = '900 13px "Fredoka", sans-serif';
  ctx.fillStyle = "#fff7d0";
  ctx.textAlign = "center";
  ctx.fillText("TULOY PO KAYO!", 0, 5, 120);
  paint(ctx, "M-72 23 H72 V307 H-72Z", "#156078af", 2);
  for (const x of [-63, 53]) {
    ctx.save();
    ctx.translate(x, 33);
    for (let i = 0; i < 11; i++) {
      paint(ctx, "M0 6 L5 0 L10 6 V12 L5 6 L0 12Z", "#ffda74");
      ctx.translate(0, 24);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawDiningFloor(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 324, GAME_WIDTH, GAME_HEIGHT - 324);
  ctx.clip();
  ctx.fillStyle = "#9bb4b6";
  ctx.fillRect(0, 324, GAME_WIDTH, GAME_HEIGHT - 324);
  for (let y = 324; y < GAME_HEIGHT + 30; y += 36) {
    const row = (y - 324) / 36;
    for (let x = (row % 2) * 60; x <= GAME_WIDTH; x += 120) {
      ctx.save();
      ctx.translate(x, y);
      paint(ctx, "M-59 0 L0 -35 L59 0 L0 35Z", row % 2 ? "#d3dfce" : "#b5d3cd");
      paint(ctx, "M-58 0 L0 -35 L58 0 L0 -31Z", "#fff9d751");
      paint(ctx, "M-10 0 L0 -6 L10 0 L0 6Z", "#36777a26");
      ctx.restore();
    }
  }
  // Metal shutters and hazard stripes frame both entrances.
  for (const x of [0, GAME_WIDTH]) {
    ctx.save();
    ctx.translate(x, 324);
    if (x) ctx.scale(-1, 1);
    ctx.fillStyle = navy;
    ctx.fillRect(0, 0, 28, 400);
    ctx.fillStyle = "#395471";
    ctx.fillRect(28, 0, 6, 400);
    for (let y = 0; y < 400; y += 24) {
      paint(ctx, "M0 0 H18 V14 H0Z", "#375e79");
      paint(ctx, "M19 0 L28 8 V20 L19 12Z", "#ffc642");
      ctx.translate(0, 24);
    }
    ctx.restore();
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

function drawStationSprite(ctx: CanvasRenderingContext2D, id: StationId): void {
  ctx.clearRect(0, 0, 216, 128);
  const ox = 5;
  const oy = 8;
  const barColors: Record<StationId, string> = {
    rice_cooker: "#ef9b16",
    kawali: "#ec5232",
    kaldero: "#3f66ad",
    ihawan: "#d72c4c",
    drink_dessert_bar: "#008f94",
  };
  ctx.lineJoin = "round";
  // Chamfered steel shell with an enamel visor and a floating burner.
  paint(ctx, "M26 19 H204 V108 L188 125 H26 L14 108Z", "#14274288");
  paint(ctx, "M20 17 H206 V101 L188 119 H22 L10 102Z", "#89b5c8", 3);
  paint(ctx, "M22 20 H205 V97 L189 113 H21 L10 98Z", "#fff7e3", 2);
  paint(ctx, "M6 12 L21 5 H210 L196 40 H20Z", barColors[id], 3);
  paint(ctx, "M12 12 L21 7 H206 L204 11 H26Z", "#fff9cb9a");
  paint(ctx, "M16 14 H21 L29 30 H24Z M193 14 H199 L192 30 H186Z", "#fff8c9");
  if (id !== "drink_dessert_bar") {
    paint(ctx, "M26 14 H31 L39 30 H34Z M183 14 H189 L182 30 H176Z", "#fff8c9");
  }
  for (const [r, color] of [[34, navy], [31, barColors[id]], [27, "#fffdf6"]] as const) {
    ctx.beginPath();
    ctx.arc(ox + 32, oy + 68, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.fillStyle = "#70433242";
  ctx.beginPath();
  ctx.ellipse(ox + 34, oy + 83, 21, 8, 0, 0, Math.PI * 2);
  ctx.fill();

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

  paint(ctx, "M17 34 H231 V82 H17Z", "#aeccd2", 1.5);
  paint(ctx, "M20 36 H51 L26 80 H20Z M74 36 H89 L64 80 H49Z M190 36 H206 L180 80 H164Z", "#ffffff63");
  // Turo-turo glass display sheen
  const glass = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  glass.addColorStop(0, "rgba(186, 230, 253, 0.45)");
  glass.addColorStop(0.5, "rgba(255, 255, 255, 0.25)");
  glass.addColorStop(1, "rgba(251, 191, 36, 0.2)");
  ctx.fillStyle = glass;
  roundRect(ctx, ox + 6, oy + 24, w - 12, h - 30, 8);
  ctx.fill();

  // Top amber header strip
  ctx.fillStyle = "#63dbce";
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

  // Tubular blue pedestal under the laminate.
  ctx.fillStyle = unlocked ? "#234965" : "#233044";
  roundRect(ctx, cx - tw / 2 + 2, cy - th / 2 + 6, tw - 4, th + 2, 20);
  ctx.fill();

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
  ctx.fillStyle = unlocked ? "#e332488c" : "#d4ccc22c";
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
