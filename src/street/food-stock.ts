export type StockSpec = Readonly<{ id: string; opening: number; cap: number; restockCost: number }>;
export type StockSnapshot = Readonly<{ version: 1; quantities: Readonly<Record<string, number>> }>;
type StockFailure = "unknown-food" | "sold-out" | "shelf-full" | "insufficient-funds" | "shift-active" | "invalid";
export type StockResult = { ok: true; stock: StockSnapshot } | { ok: false; reason: StockFailure };
export type RestockResult = { ok: true; stock: StockSnapshot; balance: number; paid: number } |
  { ok: false; reason: StockFailure };

const int = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const qty = (v: unknown): v is number => int(v) && v >= 0;
const allowedId = (id: string) => /^[A-Za-z0-9_-]{1,40}$/.test(id) &&
  !["__proto__", "constructor", "prototype"].includes(id);
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const fail = (reason: StockFailure): {ok:false;reason:StockFailure} => ({ok:false, reason});
function catalog(specs: readonly StockSpec[]): boolean {
  return specs.length > 0 && new Set(specs.map(s => s.id)).size === specs.length &&
    specs.every(s => allowedId(s.id) && qty(s.opening) && qty(s.cap) && s.cap > 0 &&
      s.opening <= s.cap && int(s.restockCost) && s.restockCost > 0);
}
function snap(qs: Record<string, number>): StockSnapshot {
  return Object.freeze({ version: 1 as const, quantities: Object.freeze(qs) });
}

export function loadStock(saved: unknown, specs: readonly StockSpec[]):
  {ok:true; stock:StockSnapshot; migrated:boolean} | {ok:false;reason:"invalid-stock"} {
  if (!catalog(specs)) return {ok:false,reason:"invalid-stock"};
  if (saved === undefined) {
    return {ok:true, stock:snap(Object.fromEntries(specs.map(s => [s.id,s.opening]))), migrated:true};
  }
  if (!saved || typeof saved !== "object") return {ok:false,reason:"invalid-stock"};
  const m = saved as {version?:unknown; quantities?:unknown};
  if (m.version !== 1 || !m.quantities || typeof m.quantities !== "object" || Array.isArray(m.quantities))
    return {ok:false,reason:"invalid-stock"};
  const q = m.quantities as Record<string,unknown>;
  if (Object.keys(q).length !== specs.length || specs.some(s => !own(q,s.id) || !qty(q[s.id]) || (q[s.id] as number) > s.cap))
    return {ok:false,reason:"invalid-stock"};
  return {ok:true, stock:snap(Object.fromEntries(specs.map(s=>[s.id,q[s.id] as number]))), migrated:false};
}

export function takeOneFood(stock: StockSnapshot, specs: readonly StockSpec[], id: string): StockResult {
  const raw = loadStock(stock,specs);
  if (!raw.ok) return fail("invalid");
  if (!own(raw.stock.quantities,id)) return fail("unknown-food");
  const current = raw.stock.quantities[id];
  if (current === 0) return fail("sold-out");
  return { ok:true, stock:snap({...raw.stock.quantities,[id]:current-1}) };
}

export function purchaseRestock(stock: StockSnapshot, specs: readonly StockSpec[], request: Readonly<{
  id:string; units:number; balance:number; phase:"shift"|"after-day";
}>): RestockResult {
  if (request.phase !== "after-day") return fail("shift-active");
  const raw = loadStock(stock,specs);
  if (!raw.ok || !qty(request.balance) || !int(request.units) || request.units <= 0) return fail("invalid");
  const spec = specs.find(s=>s.id===request.id);
  if (!spec) return fail("unknown-food");
  const current = raw.stock.quantities[spec.id];
  if (request.units > spec.cap-current) return fail("shelf-full");
  const paid = request.units*spec.restockCost;
  if (!int(paid)) return fail("invalid");
  if (paid > request.balance) return fail("insufficient-funds");
  return {ok:true, stock:snap({...raw.stock.quantities,[spec.id]:current+request.units}),
    balance:request.balance-paid, paid};
}


// Identifiers for the verified Bayanihan build. Configure numbers at integration, not from prices.
export const FRYER_FOOD_IDS = Object.freeze(["fish-balls", "kwek-kwek", "isaw", "fries", "kikiam"] as const);
export const SELF_SERVE_FOOD_IDS = Object.freeze(["fish-balls", "turon"] as const);
export type StockEconomy = Readonly<{
  version: 1; stock: StockSnapshot; balance: number; lastClosedSerial: number;
}>;
const PRE_KIKIAM_IDS = ["fish-balls","kwek-kwek","isaw","fries","turon"] as const;
function addKikiamToExactPriorStock(saved: unknown, specs: readonly StockSpec[]): StockSnapshot | null {
  // Strict one-time compatibility case. A partial/unknown six-SKU save is not an upgrade.
  if (!catalog(specs) || specs.length !== PRE_KIKIAM_IDS.length + 1) return null;
  const kikiam = specs.find(s => s.id === "kikiam");
  const prior = specs.filter(s => s.id !== "kikiam");
  if (!kikiam || PRE_KIKIAM_IDS.some(id => !prior.some(s => s.id === id))) return null;
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return null;
  const record = saved as { version?: unknown; quantities?: unknown };
  if (!own(record,"version") || !own(record,"quantities") || record.version !== 1 ||
      !record.quantities || typeof record.quantities !== "object" || Array.isArray(record.quantities)) return null;
  const values = record.quantities as object;
  // Non-enumerable, symbol or inherited additions are not part of the persisted JSON contract.
  if (Reflect.ownKeys(values).length !== PRE_KIKIAM_IDS.length || own(values,"kikiam")) return null;
  const priorStock = loadStock(saved,prior);
  if (!priorStock.ok || priorStock.migrated) return null;
  return snap({ ...priorStock.stock.quantities, kikiam:kikiam.opening });
}

export function loadStockEconomy(saved: unknown, specs: readonly StockSpec[]):
  {ok:true; state:StockEconomy; migrated:boolean} | {ok:false;reason:"invalid-economy"} {
  if (saved === undefined) {
    const stock = loadStock(undefined,specs);
    return stock.ok ? {ok:true,state:Object.freeze({version:1,stock:stock.stock,balance:0,lastClosedSerial:0}),migrated:true}
      : {ok:false,reason:"invalid-economy"};
  }
  if (!saved || typeof saved!=="object" || Array.isArray(saved)) return {ok:false,reason:"invalid-economy"};
  const v = saved as Partial<StockEconomy>;
  if (v.version!==1 || !qty(v.balance) || !qty(v.lastClosedSerial) || !own(v,"stock") || v.stock===undefined)
    return {ok:false,reason:"invalid-economy"};
  const s = loadStock(v.stock,specs);
  if (s.ok) return {ok:true,state:Object.freeze({version:1,stock:s.stock,balance:v.balance,lastClosedSerial:v.lastClosedSerial}),migrated:false};
  const migrated = addKikiamToExactPriorStock(v.stock,specs);
  if (!migrated) return {ok:false,reason:"invalid-economy"};
  return {ok:true,state:Object.freeze({version:1,stock:migrated,balance:v.balance,lastClosedSerial:v.lastClosedSerial}),migrated:true};
}

// Credit even a missed-quota shift only if that policy is chosen by the integrator.
// caller supplies actual gross run sales, never best, quota, day number or untrusted save UI.
export function settleClosedShift(state:StockEconomy, specs:readonly StockSpec[], serial:number, earned:number):
  {ok:true; state:StockEconomy} | {ok:false;reason:"invalid"|"already-settled"} {
  const base = loadStockEconomy(state,specs);
  if (!base.ok || !int(serial) || serial<1 || !qty(earned)) return {ok:false,reason:"invalid"};
  if (serial<=base.state.lastClosedSerial) return {ok:false,reason:"already-settled"};
  if (serial!==base.state.lastClosedSerial+1 || !int(base.state.balance+earned))
    return {ok:false,reason:"invalid"};
  return {ok:true,state:Object.freeze({...base.state,balance:base.state.balance+earned,lastClosedSerial:serial})};
}
