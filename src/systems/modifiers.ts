import { getDayConfig } from "../data/days";

/**
 * Gameplay effects for the 9 shop upgrades in `SHOP_UPGRADES`.
 * Each id is read here and applied by the kitchen, timers, and spawner.
 */
export interface KitchenModifiers {
  walkSpeedMultiplier: number;
  riceCookSec: number;
  riceScoops: number;
  kawaliSlots: number;
  /** Extra ready-hold seconds from the non-stick kawali upgrade. */
  kawaliExtraReadySec: number;
  kalderoServings: number;
  grillSlots: number;
  haloHaloCookSec: number;
  patienceMultiplier: number;
  counterSlots: number;
  tableCount: number;
}

export function resolveModifiers(day: number, upgrades: readonly string[]): KitchenModifiers {
  const owned = new Set(upgrades);
  const cfg = getDayConfig(day);
  const fourthTable = owned.has("fourth_dining_table") || day >= 4;
  const tableCount = fourthTable ? Math.max(cfg.tableCount, 4) : Math.min(cfg.tableCount, 3);

  return {
    walkSpeedMultiplier: owned.has("fast_tsinelas") ? 1.25 : 1,
    riceCookSec: owned.has("turbo_rice_cooker") ? 2.5 : 4,
    riceScoops: owned.has("turbo_rice_cooker") ? 8 : 6,
    kawaliSlots: owned.has("second_kawali_burner") ? 2 : 1,
    kawaliExtraReadySec: owned.has("second_kawali_burner") ? 3 : 0,
    kalderoServings: owned.has("jumbo_kaldero") ? 6 : 4,
    grillSlots: owned.has("double_grill_grate") ? 2 : 1,
    haloHaloCookSec: owned.has("electric_ice_shaver") ? 2 : 4,
    patienceMultiplier: owned.has("electric_fan_decor") ? 1.2 : 1,
    counterSlots: owned.has("third_counter_slot") ? 3 : 2,
    tableCount,
  };
}
