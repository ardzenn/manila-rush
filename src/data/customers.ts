import type { CustomerArchetype, CustomerArchetypeId } from "../types/game";

/**
 * The 5 Filipino customer archetypes in Manila Rush.
 */
export const CUSTOMER_ARCHETYPES: Record<CustomerArchetypeId, CustomerArchetype> = {
  estudyante: {
    id: "estudyante",
    name: "Estudyante (Student)",
    maxPatienceSec: 35,
    maxHearts: 4,
    baseTipRate: 0.1,
    wrongDishHeartPenalty: 1,
    minOrderSize: 1,
    maxOrderSize: 1,
    preferredDishes: ["sagot_gulaman", "lumpiang_shanghai", "tapsilog"],
    unlockDay: 1,
    quirkSummary:
      "Orders cheap/fast dishes (Sago't Gulaman, Lumpia, Tapsilog); forgiving queue patience.",
    avatarColor: 0x38bdf8,
  },
  jeepney_driver: {
    id: "jeepney_driver",
    name: "Jeepney Driver",
    maxPatienceSec: 22,
    maxHearts: 3,
    baseTipRate: 0.15,
    rushBonusPesos: 15,
    wrongDishHeartPenalty: 1,
    minOrderSize: 1,
    maxOrderSize: 1,
    preferredDishes: ["pork_adobo", "tapsilog", "pork_bbq"],
    unlockDay: 1,
    quirkSummary:
      "Short queue patience between routes; orders heavy rice meals with +₱15 rush bonus.",
    avatarColor: 0xfacc15,
  },
  office_worker: {
    id: "office_worker",
    name: "Office Worker",
    maxPatienceSec: 26,
    maxHearts: 4,
    baseTipRate: 0.2,
    wrongDishHeartPenalty: 1,
    minOrderSize: 2,
    maxOrderSize: 2,
    preferredDishes: ["tapsilog", "pancit_canton", "pork_adobo", "sagot_gulaman"],
    unlockDay: 2,
    quirkSummary:
      "Lunch-rush regular; orders Main + Drink combos. Bonus tip if both arrive within 4s.",
    avatarColor: 0x818cf8,
  },
  tita_lola: {
    id: "tita_lola",
    name: "Tita / Lola",
    maxPatienceSec: 40,
    maxHearts: 5,
    baseTipRate: 0.25,
    wrongDishHeartPenalty: 2,
    minOrderSize: 1,
    maxOrderSize: 2,
    preferredDishes: ["sinigang_na_baboy", "halo_halo", "pork_adobo"],
    unlockDay: 3,
    quirkSummary:
      "Patient while waiting, but loses 2 hearts immediately on wrong or overcooked food.",
    avatarColor: 0xf472b6,
  },
  balikbayan: {
    id: "balikbayan",
    name: "Balikbayan",
    maxPatienceSec: 32,
    maxHearts: 5,
    baseTipRate: 0.35,
    wrongDishHeartPenalty: 1,
    minOrderSize: 2,
    maxOrderSize: 3,
    preferredDishes: [
      "pork_adobo",
      "sinigang_na_baboy",
      "pork_bbq",
      "halo_halo",
      "lumpiang_shanghai",
    ],
    unlockDay: 4,
    quirkSummary:
      "Orders 2-3 dishes at once (feast order). Appears Days 4-5; highest tip & score swing.",
    avatarColor: 0x34d399,
  },
};

export const CUSTOMER_ARCHETYPE_LIST: CustomerArchetype[] =
  Object.values(CUSTOMER_ARCHETYPES);

export function getUnlockedCustomersForDay(day: number): CustomerArchetype[] {
  return CUSTOMER_ARCHETYPE_LIST.filter((c) => c.unlockDay <= day);
}
