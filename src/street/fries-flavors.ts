export const FRIES_FLAVORS = ["barbecue","sour-cream"] as const;
export type FriesFlavor = typeof FRIES_FLAVORS[number];
export const FRIES_FLAVOR_LABELS: Readonly<Record<FriesFlavor,string>> = Object.freeze({
  barbecue:"Barbecue",
  "sour-cream":"Sour Cream",
});

// Per-customer, and held for all retries. Does not change the stall's food/sauce RNG.
export function friesFlavorForOrder(day: number, order: number): FriesFlavor {
  return ((day % 2) + (order % 2)) % 2 === 0 ? "barbecue" : "sour-cream";
}

export function acceptsFriesFlavor(requested: FriesFlavor, selected: unknown): boolean {
  return (selected === "barbecue" || selected === "sour-cream") && selected === requested;
}
