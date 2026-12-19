type Beat = "greet" | "thanks" | "pay";
type Register = "plain" | "casual" | "light-mix";
const PERSONAS = {
  Mika:"casual", Jun:"plain", Lita:"plain", Paolo:"casual", Nico:"light-mix",
  "Konsi Bando":"plain", "Tali Takes":"light-mix", "Ate Sinta":"casual",
} as const satisfies Record<string,Register>;
const LINES = {
  plain:{greet:["Pabili po!","Magandang araw po."],thanks:["Salamat po!","Maraming salamat!"],
    pay:["Bayad po!","Eto po ang bayad."]},
  casual:{greet:["Hi po, pabili!","Hello, pabili po."],thanks:["Thanks po!","Salamat, ingat po!"],
    pay:["Bayad ko po.","Eto po, payment."]},
  "light-mix":{greet:["Hi! Pabili sana.","Hello! Pabili lang."],thanks:["Thanks, ha!","Thank you po!"],
    pay:["Here po, payment.","Eto na po, thanks."]},
} as const;

function register(name:string):Register{
  return Object.prototype.hasOwnProperty.call(PERSONAS,name)
    ? PERSONAS[name as keyof typeof PERSONAS] : "plain";
}
function alternate(day:number,serial:number):number{
  const pair=(n:number)=>Number.isSafeInteger(n)&&n>=0?n%2:0;
  return (pair(day)+pair(serial))%2;
}
export function customerLine(name:string,day:number,serial:number,beat:Beat):string{
  return LINES[register(name)][beat][alternate(day,serial)];
}
export function customerOrderText(name:string,day:number,serial:number,canonical:string):string{
  const mode=register(name), alt=alternate(day,serial);
  const ending=mode==="plain"?(alt?" po.":", po!"):
    mode==="casual"?(alt?", please.":", po!"):
      (alt?", please.":" na lang.");
  return canonical+ending;
}
export function customerSelfServeLine(name:string,snack:string):string{
  const mode=register(name);
  return mode==="plain"?"Ako na! "+snack:mode==="casual"?snack+" na lang!":"I'll get "+snack+".";
}
