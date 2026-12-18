import Phaser from "phaser";
import type { DishId } from "../types/game";
import { dishTextureKey, registerAnimeFoodTextures, type DishQuality } from "./animeFood";

export type { DishQuality } from "./animeFood";

/** Crisp cel-shaded anime dish graphic, centered on (0, 0). */
export function makeDishGraphic(
  scene: Phaser.Scene,
  dishId: DishId,
  size: number,
  quality: DishQuality = "perfect"
): Phaser.GameObjects.Container {
  const key = dishTextureKey(dishId, quality);
  if (!scene.textures.exists(key)) {
    registerAnimeFoodTextures(scene);
  }
  const sprite = new Phaser.GameObjects.Image(scene, 0, 0, key);
  sprite.setDisplaySize(size * 1.45, size * 1.45);
  return new Phaser.GameObjects.Container(scene, 0, 0, [sprite]);
}
