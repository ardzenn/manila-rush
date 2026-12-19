export const CUSTOMER_SAUCE_IDS = ["suka","matamis"] as const;
export type CustomerSauce = typeof CUSTOMER_SAUCE_IDS[number];
export type Lane = "player" | "customer";
export const CONDIMENT_LABELS = Object.freeze({
  "player:suka":"Suka","player:tamis":"Matamis","player:ketchup":"Banana ketchup", "player:fryer-oil":"Fryer oil",
  "player:barbecue":"Barbecue powder","player:sour-cream":"Sour Cream powder",
  "customer:suka":"Suka","customer:matamis":"Matamis"
});
export type CondimentId = keyof typeof CONDIMENT_LABELS;
export type RefillResult = "refilled" | "wrong-target" | "not-empty" | "full" | "empty" | "invalid";
export type FryerStartResult = "applied" | "empty" | "unaccepted" | "invalid";
export type ApplyResult = "applied" | "empty" | "already-applied" | "invalid";
type Slot = "sauce" | "powder" | "ketchup";
type Serving = {serial:number; active:boolean; used:Set<Slot>};
export function customerCondiment(id:CustomerSauce):`customer:${CustomerSauce}` { return `customer:${id}`; }
const ids=Object.keys(CONDIMENT_LABELS) as CondimentId[];
const valid=(id:unknown):id is CondimentId => typeof id==="string"&&Object.hasOwn(CONDIMENT_LABELS,id);
const validLane=(lane:unknown):lane is Lane => lane==="player"||lane==="customer";
const slot=(id:CondimentId):Slot => id==="player:ketchup"?"ketchup":
  id==="player:barbecue"||id==="player:sour-cream"?"powder":"sauce";
const oil:CondimentId="player:fryer-oil";
const capacity=(id:CondimentId) => id===oil?16: id.startsWith("customer:")||slot(id)==="powder"?5:6;

export function createCondimentLevels(){
  const amounts=new Map(ids.map(id=>[id,capacity(id)]));
  const startingReserve=(id:CondimentId)=>id===oil||id.startsWith("customer:")?2:3;
  const reserves=new Map(ids.map(id=>[id,startingReserve(id)]));
  const supplyListeners=new Set<(id:CondimentId,count:number)=>void>();
  let acceptingFryer=false;
  const servings:Record<Lane,Serving>={
    player:{serial:0,active:false,used:new Set()},customer:{serial:0,active:false,used:new Set()}
  };
  const listeners=new Set<(id:CondimentId,fraction:number)=>void>();
  const level=(id:CondimentId)=>valid(id)?(amounts.get(id)??0)/capacity(id):0;
  const hasFill=(id:CondimentId)=>level(id)>0;
  function redraw(id:CondimentId){
    const f=level(id);
    for(const notify of [...listeners]){
      try{notify(id,f);}catch(error){console.error("Condiment display update failed",error);}
    }
  }
  function beginServing(lane:Lane,serial:number):boolean{
    if(!validLane(lane)||!Number.isSafeInteger(serial)||serial<=servings[lane].serial)return false;
    servings[lane]={serial,active:true,used:new Set()};
    return true;
  }
  function endServing(lane:Lane,serial:number):boolean{
    if(!validLane(lane)||!servings[lane].active||servings[lane].serial!==serial)return false;
    servings[lane].active=false; return true;
  }
  function tryApply(lane:Lane,serial:number,id:CondimentId):ApplyResult{
    if(!validLane(lane)||!valid(id)||id===oil||!id.startsWith(lane+":")||
      !Number.isSafeInteger(serial)||serial<=0||!servings[lane].active||servings[lane].serial!==serial)return "invalid";
    const entry=servings[lane], target=slot(id);
    if(target==="ketchup"&&!entry.used.has("powder"))return "invalid";
    if(entry.used.has(target)||(target==="sauce"&&entry.used.has("powder"))||
      (target==="powder"&&entry.used.has("sauce")))return "already-applied";
    const remaining=amounts.get(id)??0;
    if(remaining<=0)return "empty";
    // Commit both counters before notifying any display. A re-entrant repaint cannot reapply.
    entry.used.add(target);
    amounts.set(id,remaining-1);
    redraw(id);
    return "applied";
  }
  function reserve(id:CondimentId):number {
    return valid(id)?(reserves.get(id)??0):0;
  }
  function showReserve(id:CondimentId):void {
    for(const notify of [...supplyListeners]){
      try{notify(id,reserve(id));}catch(error){console.error("Supply display update failed",error);}
    }
  }
  function listSupplies(){
    return Object.freeze(ids.map(id=>Object.freeze({id,label:CONDIMENT_LABELS[id],count:reserve(id)})));
  }
  function refillFromSupply(supplyId:CondimentId,targetId:CondimentId):RefillResult{
    if(acceptingFryer||!valid(supplyId)||!valid(targetId))return "invalid";
    if(supplyId!==targetId)return "wrong-target";
    if(level(targetId)===1)return "full";
    if(level(targetId)>0)return "not-empty";
    const packets=reserve(supplyId);
    if(packets<=0)return "empty";
    reserves.set(supplyId,packets-1);
    amounts.set(targetId,capacity(targetId));
    redraw(targetId);showReserve(supplyId);
    return "refilled";
  }
  // Compatibility for detached transition only; the physical drawer invokes refillFromSupply.
  function refill(id:CondimentId):boolean{
    return refillFromSupply(id,id)==="refilled";
  }
  function tryStartFryer(accept:()=>boolean):FryerStartResult{
    if(acceptingFryer||typeof accept!=="function")return "invalid";
    const amount=amounts.get(oil)??0;
    if(amount<=0)return "empty";
    acceptingFryer=true;
    try{
      if(accept()!==true)return "unaccepted";
      amounts.set(oil,amount-1);
      redraw(oil);
      return "applied";
    }finally{
      acceptingFryer=false;
    }
  }
  // Call once per actual shift start, never on a phase reset, cook, or drawer open.
  function beginShiftSupplies():boolean{
    if(acceptingFryer)return false;
    for(const id of ids){amounts.set(id,capacity(id));reserves.set(id,startingReserve(id));}
    for(const id of ids){redraw(id);showReserve(id);}
    return true;
  }
  function subscribeSupply(fn:(id:CondimentId,count:number)=>void){
    supplyListeners.add(fn);
    return ()=>{supplyListeners.delete(fn);};
  }
  function subscribe(fn:(id:CondimentId,fraction:number)=>void){
    listeners.add(fn);
    return ()=>{listeners.delete(fn);};
  }
  return Object.freeze({level,hasFill,beginServing,endServing,tryApply,refill,subscribe,reserve,listSupplies,refillFromSupply,tryStartFryer,beginShiftSupplies,subscribeSupply});
}
export type CondimentLevels = ReturnType<typeof createCondimentLevels>;
