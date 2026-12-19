import { FRYER_FOOD_IDS } from "./food-stock";

export const STALL_LAYOUT_KEY = "manila-rush-bayanihan-stall-layout-v1";
export const PLAYER_SAUCE_IDS = ["suka","matamis"] as const;
const OLD_PLAYER_SAUCE_IDS = ["suka","matamis","maanghang"] as const;
const FOUR_PLAYER_SAUCE_IDS = ["suka","matamis","suka-na-maanghang","matamis-na-maanghang"] as const;
export const PLAYER_SAUCE_LABELS = Object.freeze({
  suka:"Suka",matamis:"Matamis"
});
type FoodId = typeof FRYER_FOOD_IDS[number];
type SauceId = typeof PLAYER_SAUCE_IDS[number];
export type SlotGroup = "trays" | "sauces";
export type StallLayout = Readonly<{
  version: 1;
  trays: readonly FoodId[];
  sauces: readonly SauceId[];
}>;

function create(trays: readonly FoodId[], sauces: readonly SauceId[]): StallLayout {
  return Object.freeze({version:1,trays:Object.freeze([...trays]),sauces:Object.freeze([...sauces])});
}

export const DEFAULT_STALL_LAYOUT = create(FRYER_FOOD_IDS,PLAYER_SAUCE_IDS);

function isPermutation<T extends string>(order: unknown, ids: readonly T[]): order is T[] {
  return Array.isArray(order) && order.length === ids.length &&
    ids.every(id=>order.includes(id));
}

export function loadStallLayout(raw: string | null): StallLayout {
  if (raw === null) return DEFAULT_STALL_LAYOUT;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.version === 1 &&
      isPermutation(parsed.trays,FRYER_FOOD_IDS)) {
      if (isPermutation(parsed.sauces,PLAYER_SAUCE_IDS)) return create(parsed.trays,parsed.sauces);
      if (isPermutation(parsed.sauces,OLD_PLAYER_SAUCE_IDS) || isPermutation(parsed.sauces,FOUR_PLAYER_SAUCE_IDS)) {
        return create(parsed.trays,(parsed.sauces as readonly string[]).filter((id): id is SauceId => id==="suka" || id==="matamis"));
      }
      // A stale/malformed sauce array does not invalidate an otherwise valid food tray permutation.
      return create(parsed.trays,PLAYER_SAUCE_IDS);
    }
  } catch { /* Unreadable preferences never block a shift. */ }
  return DEFAULT_STALL_LAYOUT;
}

export function mayArrangeStall(phase: string): boolean {
  return phase === "intro" || phase === "over";
}

function swapped<T>(items: readonly T[], a: number, b: number): readonly T[] {
  if (a === b || !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 ||
      a >= items.length || b >= items.length) return items;
  const copy = [...items];
  [copy[a],copy[b]] = [copy[b],copy[a]];
  return copy;
}

export function swapStallSlots(layout: StallLayout, group: SlotGroup, a: number,b: number): StallLayout {
  if (group === "trays") {
    const next = swapped(layout.trays,a,b);
    return next === layout.trays ? layout : create(next,layout.sauces);
  }
  if (group === "sauces") {
    const next = swapped(layout.sauces,a,b);
    return next === layout.sauces ? layout : create(layout.trays,next);
  }
  return layout;
}
