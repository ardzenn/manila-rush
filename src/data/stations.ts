import type { StationDefinition, StationId } from "../types/game";

/**
 * The 5 cooking stations in Manila Rush following the
 * Idle -> Cooking -> Ready -> (Overcooked) -> Burnt state machine.
 */
export const STATIONS: Record<StationId, StationDefinition> = {
  rice_cooker: {
    id: "rice_cooker",
    name: "Rice Cooker",
    tagalogLabel: "Saingan",
    dishIds: ["tapsilog", "pork_adobo", "sinigang_na_baboy"],
    isBatchStation: true,
    defaultCookTimeSec: 4,
    batchServings: 6,
    readyHoldSec: null,
    burnAtSec: null,
    trashPenaltyPesos: 0,
    upgrade: {
      id: "turbo_rice_cooker",
      name: "Turbo Rice Cooker",
      costPesos: 150,
      description: "Cooks 8 scoops in 2.5s instead of 6 scoops in 4s.",
    },
    color: 0xe5e7eb,
  },
  kawali: {
    id: "kawali",
    name: "Kawali",
    tagalogLabel: "Frying / Wok",
    dishIds: ["tapsilog", "lumpiang_shanghai", "pancit_canton"],
    isBatchStation: false,
    defaultCookTimeSec: 5,
    readyHoldSec: 5,
    burnAtSec: 5,
    trashPenaltyPesos: 20,
    upgrade: {
      id: "second_kawali_burner",
      name: "2nd Kawali Burner",
      costPesos: 180,
      description: "Non-stick second burner: cook two kawali dishes at once, and fried food takes 3s longer to burn.",
    },
    color: 0xf97316,
  },
  kaldero: {
    id: "kaldero",
    name: "Kaldero",
    tagalogLabel: "Stew Pot",
    dishIds: ["pork_adobo", "sinigang_na_baboy"],
    isBatchStation: true,
    defaultCookTimeSec: 8,
    batchServings: 4,
    readyHoldSec: 15,
    overcookedAtSec: 15,
    burnAtSec: 25,
    trashPenaltyPesos: 20,
    upgrade: {
      id: "jumbo_kaldero",
      name: "Jumbo Kaldero",
      costPesos: 220,
      description: "Increases stew pot capacity from 4 servings to 6 servings.",
    },
    color: 0xb45309,
  },
  ihawan: {
    id: "ihawan",
    name: "Ihawan",
    tagalogLabel: "Charcoal Grill",
    dishIds: ["pork_bbq"],
    isBatchStation: false,
    defaultCookTimeSec: 7,
    readyHoldSec: 4,
    burnAtSec: 4,
    trashPenaltyPesos: 20,
    upgrade: {
      id: "double_grill_grate",
      name: "Double Grill Grate",
      costPesos: 210,
      description: "Grill two BBQ skewer orders simultaneously.",
    },
    color: 0xdc2626,
  },
  drink_dessert_bar: {
    id: "drink_dessert_bar",
    name: "Drink & Dessert Bar",
    tagalogLabel: "Palamig & Halo-Halo",
    dishIds: ["sagot_gulaman", "halo_halo"],
    isBatchStation: false,
    defaultCookTimeSec: 2,
    readyHoldSec: 8,
    burnAtSec: 8,
    trashPenaltyPesos: 20,
    upgrade: {
      id: "electric_ice_shaver",
      name: "Electric Ice Shaver",
      costPesos: 190,
      description: "Cuts Halo-Halo prep time from 4s down to 2s.",
    },
    color: 0x0ea5e9,
  },
};

export const STATION_LIST: StationDefinition[] = Object.values(STATIONS);

export const SERVING_COUNTER_CONFIG = {
  id: "serving_counter" as const,
  name: "Serving Counter",
  defaultSlots: 2,
  upgradedSlots: 3,
  upgradeCostPesos: 170,
};

export const BASURAHAN_CONFIG = {
  id: "basurahan" as const,
  name: "Basurahan",
  trashPenaltyPesos: 20,
};
