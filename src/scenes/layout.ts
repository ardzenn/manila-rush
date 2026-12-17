import type { StationId } from "../types/game";

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const STATION_POS: Record<StationId, { x: number; y: number }> = {
  rice_cooker: { x: 150, y: 198 },
  kawali: { x: 390, y: 198 },
  kaldero: { x: 630, y: 198 },
  ihawan: { x: 870, y: 198 },
  drink_dessert_bar: { x: 1110, y: 198 },
};

export const TABLE_SLOTS = [
  { x: 455, y: 448 },
  { x: 735, y: 448 },
  { x: 455, y: 608 },
  { x: 735, y: 608 },
];

export const QUEUE_X = 132;
export const QUEUE_Y = [392, 468, 544, 620];

export const COUNTER_POS = { x: 1036, y: 352 };
export const TRASH_POS = { x: 1190, y: 352 };
export const NENA_START = { x: 900, y: 490 };

export const STATION_W = 210;
export const STATION_H = 126;
export const TABLE_W = 214;
export const TABLE_H = 108;
