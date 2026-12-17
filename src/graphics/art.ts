import Phaser from "phaser";
import type { DishId } from "../types/game";

export type DishQuality = "perfect" | "overcooked" | "burnt";

function g(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  return new Phaser.GameObjects.Graphics(scene);
}

/** Recognizable 32px dish icon, centered on (0, 0). */
export function makeDishGraphic(
  scene: Phaser.Scene,
  dishId: DishId,
  size: number,
  quality: DishQuality = "perfect"
): Phaser.GameObjects.Container {
  const plate = g(scene);
  drawDish(plate, dishId);
  if (quality === "overcooked") {
    plate.fillStyle(0x9a3412, 0.35);
    plate.fillCircle(0, 0, 15);
  }
  if (quality === "burnt") {
    plate.fillStyle(0x1c1917, 0.78);
    plate.fillCircle(0, 0, 15);
    plate.fillStyle(0x44403c, 0.9);
    plate.fillCircle(-4, -2, 3);
    plate.fillCircle(5, 1, 2);
  }
  const wrap = new Phaser.GameObjects.Container(scene, 0, 0, [plate]);
  wrap.setScale(size / 32);
  return wrap;
}

function drawDish(gfx: Phaser.GameObjects.Graphics, dishId: DishId): void {
  switch (dishId) {
    case "tapsilog": {
      gfx.fillStyle(0xfff7ed, 1);
      gfx.fillCircle(0, 1, 14);
      gfx.lineStyle(2, 0x9a3412, 1);
      gfx.strokeCircle(0, 1, 14);
      gfx.fillStyle(0xf8fafc, 1);
      gfx.fillEllipse(-5, 2, 12, 8);
      gfx.fillStyle(0xfacc15, 1);
      gfx.fillCircle(4, -1, 5);
      gfx.fillStyle(0xf59e0b, 1);
      gfx.fillCircle(4, -1, 2.2);
      gfx.fillStyle(0x7c2d12, 1);
      gfx.fillRoundedRect(-12, -4, 8, 5, 1);
      break;
    }
    case "sagot_gulaman": {
      gfx.fillStyle(0x78350f, 1);
      gfx.fillRoundedRect(-8, -4, 16, 18, 3);
      gfx.fillStyle(0xc2410c, 0.95);
      gfx.fillRoundedRect(-6, -2, 12, 12, 2);
      gfx.fillStyle(0xfef3c7, 1);
      gfx.fillCircle(-2, 2, 1.6);
      gfx.fillCircle(2, 5, 1.6);
      gfx.fillCircle(0, 0, 1.4);
      gfx.fillStyle(0xfffbeb, 0.9);
      gfx.fillCircle(-3, -6, 2);
      gfx.fillCircle(3, -5, 1.6);
      gfx.lineStyle(2, 0xfde68a, 1);
      gfx.lineBetween(4, -12, 2, -2);
      break;
    }
    case "pork_adobo": {
      gfx.fillStyle(0x44403c, 1);
      gfx.fillEllipse(0, 4, 26, 14);
      gfx.fillStyle(0x3f2a1d, 1);
      gfx.fillEllipse(0, 2, 18, 10);
      gfx.fillStyle(0x7c4a2d, 1);
      gfx.fillCircle(-3, 1, 3);
      gfx.fillCircle(3, 3, 2.4);
      gfx.fillStyle(0xfde68a, 0.8);
      gfx.fillCircle(1, 0, 1.2);
      break;
    }
    case "lumpiang_shanghai": {
      gfx.fillStyle(0xf5d0a9, 1);
      gfx.fillRoundedRect(-12, -8, 24, 6, 3);
      gfx.fillStyle(0xfbbf24, 1);
      gfx.fillRoundedRect(-12, -1, 24, 6, 3);
      gfx.fillStyle(0xd97706, 1);
      gfx.fillRoundedRect(-12, 6, 24, 6, 3);
      gfx.fillStyle(0xef4444, 1);
      gfx.fillCircle(10, 8, 3);
      break;
    }
    case "pancit_canton": {
      gfx.fillStyle(0xfef3c7, 1);
      gfx.fillEllipse(0, 2, 26, 16);
      gfx.lineStyle(2, 0xea580c, 1);
      gfx.beginPath();
      gfx.arc(-4, 2, 5, 0, Math.PI, false);
      gfx.strokePath();
      gfx.beginPath();
      gfx.arc(3, 1, 4, Math.PI, Math.PI * 2, false);
      gfx.strokePath();
      gfx.fillStyle(0x65a30d, 1);
      gfx.fillCircle(6, -2, 2);
      gfx.fillStyle(0xfacc15, 1);
      gfx.fillCircle(-6, 4, 1.6);
      break;
    }
    case "sinigang_na_baboy": {
      gfx.fillStyle(0x57534e, 1);
      gfx.fillEllipse(0, 5, 26, 12);
      gfx.fillStyle(0x84cc16, 1);
      gfx.fillEllipse(0, 2, 18, 10);
      gfx.fillStyle(0xf8fafc, 1);
      gfx.fillRoundedRect(-2, -1, 7, 3, 1);
      gfx.fillStyle(0x166534, 1);
      gfx.fillCircle(4, 0, 2.4);
      gfx.fillStyle(0xfef9c3, 0.7);
      gfx.fillCircle(-5, 2, 1.5);
      break;
    }
    case "pork_bbq": {
      gfx.lineStyle(2, 0x78350f, 1);
      gfx.lineBetween(-12, 8, 10, -10);
      gfx.lineBetween(-8, 12, 14, -6);
      gfx.fillStyle(0xb91c1c, 1);
      gfx.fillCircle(-6, 4, 3);
      gfx.fillCircle(0, -1, 3);
      gfx.fillCircle(6, -6, 3);
      gfx.fillStyle(0xef4444, 1);
      gfx.fillCircle(-2, 8, 2.6);
      gfx.fillCircle(5, 2, 2.6);
      gfx.fillCircle(11, -4, 2.6);
      break;
    }
    case "halo_halo": {
      gfx.fillStyle(0xe2e8f0, 0.35);
      gfx.fillRoundedRect(-8, -14, 16, 28, 3);
      gfx.fillStyle(0x78350f, 1);
      gfx.fillRect(-7, 6, 14, 6);
      gfx.fillStyle(0x7e22ce, 1);
      gfx.fillRect(-7, 1, 14, 5);
      gfx.fillStyle(0xfacc15, 1);
      gfx.fillRect(-7, -4, 14, 5);
      gfx.fillStyle(0xf8fafc, 1);
      gfx.fillRect(-7, -9, 14, 5);
      gfx.fillStyle(0xf9a8d4, 1);
      gfx.fillRect(-7, -13, 14, 4);
      gfx.fillStyle(0xfffbeb, 1);
      gfx.fillCircle(0, -2, 1.4);
      gfx.lineStyle(2, 0x94a3b8, 1);
      gfx.strokeRoundedRect(-8, -14, 16, 28, 3);
      break;
    }
  }
}
