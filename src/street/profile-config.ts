import {loadStockEconomy,type StockSpec} from "./food-stock.ts";

export const dayKey = "manila-rush-street-day";
export const storeKey = "manila-rush-merienda-best";
export const stockKey = "manila-rush-bayanihan-stock-economy-v1";
// New tunable economy, separate from existing listed sale prices.
export const stockSpecs: readonly StockSpec[] = [
  {id:"fish-balls",opening:6,cap:12,restockCost:4},
  {id:"kwek-kwek",opening:4,cap:8,restockCost:8},
  {id:"isaw",opening:4,cap:8,restockCost:6},
  {id:"fries",opening:4,cap:8,restockCost:10},
  {id:"kikiam",opening:4,cap:8,restockCost:6},
  {id:"turon",opening:4,cap:8,restockCost:4}
];

export function readStockRecord(raw:string|null):ReturnType<typeof loadStockEconomy>{
  try{return loadStockEconomy(raw===null?undefined:JSON.parse(raw),stockSpecs);}
  catch{return {ok:false,reason:"invalid-economy"};}
}
