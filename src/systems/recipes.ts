import { getUnlockedDishesForDay, MENU_DISHES, dishShort } from "../data/menu";
import { STATIONS } from "../data/stations";
import type { DishId, StationId } from "../types/game";
import type { KitchenModifiers } from "./modifiers";

export interface CookSpec {
  cookSec: number;
  servings: number;
  burnAtSec: number | null;
  overcookedAtSec: number | null;
}

export interface RecipeChoice {
  dishId: DishId;
  label: string;
  cookSec: number;
}

export function cookSpecFor(dishId: DishId, stationId: StationId, mods: KitchenModifiers): CookSpec {
  const dish = MENU_DISHES[dishId];
  const station = STATIONS[stationId];

  if (stationId === "kaldero") {
    return {
      cookSec: dish.batchCookTimeSec ?? station.defaultCookTimeSec,
      servings: mods.kalderoServings,
      burnAtSec: station.burnAtSec,
      overcookedAtSec: station.overcookedAtSec ?? 15,
    };
  }

  if (stationId === "kawali") {
    const cookSec = dishId === "pancit_canton" ? 6 : dishId === "tapsilog" ? 5 : dish.cookTimeSec;
    return {
      cookSec,
      servings: 1,
      burnAtSec: (station.burnAtSec ?? 5) + mods.kawaliExtraReadySec,
      overcookedAtSec: null,
    };
  }

  if (stationId === "ihawan") {
    return {
      cookSec: dish.cookTimeSec,
      servings: 1,
      burnAtSec: station.burnAtSec,
      overcookedAtSec: null,
    };
  }

  if (dishId === "halo_halo") {
    return {
      cookSec: mods.haloHaloCookSec,
      servings: 1,
      burnAtSec: dish.readyHoldSec,
      overcookedAtSec: null,
    };
  }

  return {
    cookSec: dish.cookTimeSec,
    servings: 1,
    burnAtSec: null,
    overcookedAtSec: null,
  };
}

export function recipesForStation(
  stationId: StationId,
  day: number,
  mods: KitchenModifiers
): RecipeChoice[] {
  if (stationId === "rice_cooker") return [];
  return getUnlockedDishesForDay(day)
    .filter((dish) => dish.primaryStation === stationId)
    .map((dish) => {
      const spec = cookSpecFor(dish.id, stationId, mods);
      return {
        dishId: dish.id,
        cookSec: spec.cookSec,
        label: `${dishShort(dish.id)} · ${spec.cookSec}s`,
      };
    });
}
