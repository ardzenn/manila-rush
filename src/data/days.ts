import type { DayConfig, StationUpgrade } from "../types/game";

/**
 * 5-Day progression arc growing Manila Rush from a 3-table sidewalk stall
 * into a fiesta-ready kainan.
 */
export const DAY_CONFIGS: DayConfig[] = [
  {
    day: 1,
    theme: "Soft Opening",
    shiftDurationSec: 120,
    tableCount: 3,
    newDishUnlocks: ["tapsilog", "pork_adobo", "sagot_gulaman"],
    quotaStars: [450, 650, 850],
    pacingNotes: "Steady tutorial pace; 1-dish orders, Estudyante & Jeepney Driver.",
  },
  {
    day: 2,
    theme: "Merienda Crowd",
    shiftDurationSec: 130,
    tableCount: 3,
    newDishUnlocks: ["lumpiang_shanghai", "pancit_canton"],
    quotaStars: [650, 900, 1150],
    pacingNotes: "Office Workers arrive; kawali contention teaches batching & combos.",
  },
  {
    day: 3,
    theme: "Rainy Lunch",
    shiftDurationSec: 135,
    tableCount: 4,
    newDishUnlocks: ["sinigang_na_baboy"],
    quotaStars: [850, 1150, 1450],
    pacingNotes: "Two kaldero stews compete for pot time; soup rush at 1:00 mark.",
  },
  {
    day: 4,
    theme: "Street Smoke",
    shiftDurationSec: 140,
    tableCount: 4,
    newDishUnlocks: ["pork_bbq"],
    quotaStars: [1100, 1450, 1800],
    pacingNotes: "Active grill flipping while managing multi-dish Balikbayan tables.",
  },
  {
    day: 5,
    theme: "Barangay Fiesta",
    shiftDurationSec: 150,
    tableCount: 4,
    newDishUnlocks: ["halo_halo"],
    quotaStars: [1400, 1850, 2300],
    pacingNotes: "All 8 dishes & 5 customer types; twin rush waves + melting Halo-Halo.",
  },
];

export const SHOP_UPGRADES: StationUpgrade[] = [
  { id: "turbo_rice_cooker", name: "Turbo Rice Cooker", costPesos: 150, description: "2.5s cook, 8 scoops" },
  { id: "fast_tsinelas", name: "Fast Tsinelas", costPesos: 160, description: "+25% Aling Nena walk speed" },
  { id: "third_counter_slot", name: "3rd Counter Slot", costPesos: 170, description: "Hold 3 plated items on counter" },
  { id: "second_kawali_burner", name: "2nd Kawali Burner", costPesos: 180, description: "Non-stick second burner: cook 2 dishes at once, +3s before food burns" },
  { id: "electric_ice_shaver", name: "Electric Ice Shaver", costPesos: 190, description: "2s Halo-Halo prep" },
  { id: "electric_fan_decor", name: "Electric Fan & Decor", costPesos: 200, description: "+20% customer patience" },
  { id: "double_grill_grate", name: "Double Grill Grate", costPesos: 210, description: "Grill 2 Pork BBQ orders at once" },
  { id: "jumbo_kaldero", name: "Jumbo Kaldero", costPesos: 220, description: "6-serving stew batch capacity" },
  { id: "fourth_dining_table", name: "4th Dining Table", costPesos: 250, description: "Unlock 4th carinderia table" },
];

export function getDayConfig(day: number): DayConfig {
  return DAY_CONFIGS[Math.max(0, Math.min(DAY_CONFIGS.length - 1, day - 1))];
}
