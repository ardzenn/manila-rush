import { MENU_DISHES, MENU_LIST } from "./menu";
import type { DayConfig, StationUpgrade } from "../types/game";

/**
 * Opening arc growing Manila Rush from a 3-table sidewalk stall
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
  { id: "market_prep", name: "Early Market Run", costPesos: 300, description: "Start 15 seconds earlier next shift. Lasts through retries." },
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

// Different cycle lengths keep neighborhoods, specials and rush patterns rotating independently.
const ROUTE = [
  { name: "Binondo", crowd: "tita_lola", event: "Market Day" },
  { name: "Ermita", crowd: "office_worker", event: "Lunch Break" },
  { name: "Sampaloc", crowd: "estudyante", event: "Class Dismissed" },
  { name: "Intramuros", crowd: "balikbayan", event: "Homecoming" },
  { name: "Quiapo", crowd: "jeepney_driver", event: "Last Trip" },
] as const;

export function routeStop(day: number) {
  const index = day - DAY_CONFIGS.length - 1;
  if (index < 0) return null;
  return {
    ...ROUTE[index % ROUTE.length],
    circuit: 1 + Math.floor(index / ROUTE.length),
    special: MENU_LIST[index % MENU_LIST.length].id,
    rush: index % 3,
  };
}

export const SPECIAL_BONUS = 40;

export function getDayConfig(day: number): DayConfig {
  const stop = routeStop(day);
  if (stop) {
    const target = 1400 + Math.min(600, (stop.circuit - 1) * 75);
    const wave = ["an early rush", "a mid-shift rush", "a late rush"][stop.rush];
    return {
      day, theme: stop.name + " · " + stop.event, shiftDurationSec: 150,
      tableCount: 4, newDishUnlocks: [],
      quotaStars: [target, target + 450, target + 900],
      pacingNotes: "Circuit " + stop.circuit + " · Expect " + wave + ". Serve perfect " +
        MENU_DISHES[stop.special].name + " for an extra ₱" + SPECIAL_BONUS + " per plate.",
    };
  }
  return DAY_CONFIGS[Math.max(0, Math.min(DAY_CONFIGS.length - 1, day - 1))];
}
