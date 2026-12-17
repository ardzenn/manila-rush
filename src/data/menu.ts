import type { DishDefinition, DishId } from "../types/game";

/**
 * The 8 Filipino carinderia dishes in Manila Rush, unlocked across Days 1 to 5.
 * Values mirror the Manila Rush Prototype Game Design Blueprint.
 */
export const MENU_DISHES: Record<DishId, DishDefinition> = {
  tapsilog: {
    id: "tapsilog",
    name: "Tapsilog",
    unlockDay: 1,
    stations: ["rice_cooker", "kawali"],
    primaryStation: "kawali",
    requiresRiceBase: true,
    prepSteps: [
      "Scoop garlic sinangag from Rice Cooker (2s)",
      "Fry beef tapa & sunny-side-up egg on Kawali (5s)",
    ],
    cookTimeSec: 7,
    readyHoldSec: 5,
    pricePesos: 85,
    accentColor: 0xd97706,
  },
  sagot_gulaman: {
    id: "sagot_gulaman",
    name: "Sago't Gulaman",
    unlockDay: 1,
    stations: ["drink_dessert_bar"],
    primaryStation: "drink_dessert_bar",
    requiresRiceBase: false,
    prepSteps: ["Scoop sago, gulaman jelly, arnibal syrup & crushed ice (2s)"],
    cookTimeSec: 2,
    readyHoldSec: null,
    pricePesos: 30,
    accentColor: 0x92400e,
  },
  pork_adobo: {
    id: "pork_adobo",
    name: "Pork Adobo w/ Rice",
    unlockDay: 1,
    stations: ["kaldero", "rice_cooker"],
    primaryStation: "kaldero",
    requiresRiceBase: true,
    prepSteps: [
      "Pre-simmer 4-serving soy-vinegar pork pot in Kaldero (8s batch)",
      "Ladle adobo over steamed rice (1.5s)",
    ],
    cookTimeSec: 1.5,
    batchCookTimeSec: 8,
    batchServings: 4,
    readyHoldSec: 15,
    pricePesos: 95,
    accentColor: 0x78350f,
  },
  lumpiang_shanghai: {
    id: "lumpiang_shanghai",
    name: "Lumpiang Shanghai",
    unlockDay: 2,
    stations: ["kawali"],
    primaryStation: "kawali",
    requiresRiceBase: false,
    prepSteps: ["Deep-fry pork spring rolls in Kawali + plate with sweet chili (5s)"],
    cookTimeSec: 5,
    readyHoldSec: 5,
    pricePesos: 65,
    accentColor: 0xf59e0b,
  },
  pancit_canton: {
    id: "pancit_canton",
    name: "Pancit Canton",
    unlockDay: 2,
    stations: ["kawali"],
    primaryStation: "kawali",
    requiresRiceBase: false,
    prepSteps: ["Stir-fry egg noodles, veggies, soy & calamansi in Kawali (6s)"],
    cookTimeSec: 6,
    readyHoldSec: 5,
    pricePesos: 80,
    accentColor: 0xea580c,
  },
  sinigang_na_baboy: {
    id: "sinigang_na_baboy",
    name: "Sinigang na Baboy",
    unlockDay: 3,
    stations: ["kaldero", "rice_cooker"],
    primaryStation: "kaldero",
    requiresRiceBase: true,
    prepSteps: [
      "Pre-simmer 4-serving tamarind pork pot in Kaldero (10s batch)",
      "Ladle hot sinigang with steamed rice (2s)",
    ],
    cookTimeSec: 2,
    batchCookTimeSec: 10,
    batchServings: 4,
    readyHoldSec: 15,
    pricePesos: 110,
    accentColor: 0x65a30d,
  },
  pork_bbq: {
    id: "pork_bbq",
    name: "Pork BBQ (2 sticks)",
    unlockDay: 4,
    stations: ["ihawan"],
    primaryStation: "ihawan",
    requiresRiceBase: false,
    prepSteps: [
      "Grill marinated pork skewers on Ihawan (7s)",
      "Tap mid-cook baste/flip cue at 3.5s",
    ],
    cookTimeSec: 7,
    readyHoldSec: 4,
    basteCueAtSec: 3.5,
    pricePesos: 75,
    accentColor: 0xb91c1c,
  },
  halo_halo: {
    id: "halo_halo",
    name: "Halo-Halo Special",
    unlockDay: 5,
    stations: ["drink_dessert_bar"],
    primaryStation: "drink_dessert_bar",
    requiresRiceBase: false,
    prepSteps: [
      "Layer sweet beans, sago, leche flan, ube, shaved ice & evaporated milk (4s)",
    ],
    cookTimeSec: 4,
    readyHoldSec: 8,
    pricePesos: 90,
    accentColor: 0x9333ea,
  },
};

export const MENU_LIST: DishDefinition[] = Object.values(MENU_DISHES);

/** Short labels that fit speech bubbles and the tray. */
export const DISH_SHORT: Record<DishId, string> = {
  tapsilog: "Tapsilog",
  sagot_gulaman: "Sago't Gulaman",
  pork_adobo: "Adobo",
  lumpiang_shanghai: "Lumpia",
  pancit_canton: "Pancit",
  sinigang_na_baboy: "Sinigang",
  pork_bbq: "Pork BBQ",
  halo_halo: "Halo-Halo",
};

export function dishShort(id: DishId): string {
  return DISH_SHORT[id];
}

export function getUnlockedDishesForDay(day: number): DishDefinition[] {
  return MENU_LIST.filter((dish) => dish.unlockDay <= day);
}
