// The main menu uses numbered tray slots. Fries always take the dry seasoning route.
export const FRIES_FOOD_INDEX = 3;
export const FRIES_POWDER_ANCHOR = Object.freeze({x:-.98,y:1.18,z:1.65});
export const FRIES_POWDER_APPLIED_EVENT = "manila-rush:fries-powder-applied";
export type FriesPowderAppliedDetail = {
  readonly anchor: typeof FRIES_POWDER_ANCHOR;
  readonly golden: boolean;
};

export function needsFriesPowder(foodIndex:number):boolean {
  return foodIndex === FRIES_FOOD_INDEX;
}

const SELF_SERVE_SNACKS = Object.freeze(["Fish balls","Turon"] as const);
export type SelfServeSnack = (typeof SELF_SERVE_SNACKS)[number];
export function selfServeSnackAt(index:number):SelfServeSnack {
  return SELF_SERVE_SNACKS[index % SELF_SERVE_SNACKS.length]!;
}
