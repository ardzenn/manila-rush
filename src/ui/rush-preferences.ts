import {dayKey,storeKey,stockKey,readStockRecord} from "../street/profile-config.ts";

export const PREFERENCES_KEY = "manila-rush-preferences-v1";
type Reader = Pick<Storage, "getItem">;
type Writer = Pick<Storage, "setItem">;

export type RushPreferences={ sound:boolean; reduceMotion:boolean };
const defaults=():RushPreferences=>({sound:true,reduceMotion:false});

export function readPreferences(storage:Reader|null):RushPreferences{
  try{
    const data=JSON.parse(storage?.getItem(PREFERENCES_KEY)??"null");
    if(!data||data.version!==1)return defaults();
    return {sound:typeof data.sound==="boolean"?data.sound:true,
      reduceMotion:typeof data.reduceMotion==="boolean"?data.reduceMotion:false};
  }catch{return defaults();}
}
export function writePreferences(storage:Writer|null,p:RushPreferences):boolean{
  try{
    if(!storage)return false;
    storage.setItem(PREFERENCES_KEY,JSON.stringify({version:1,sound:p.sound,reduceMotion:p.reduceMotion}));
    return true;
  }catch{return false;}
}
export function readRushProgress(storage:Reader|null):{kind:"fresh"|"saved"|"blocked"|"unknown";day:number|null}{
  if(!storage)return {kind:"unknown",day:null};
  try{
    const day=storage.getItem(dayKey),best=storage.getItem(storeKey),stock=storage.getItem(stockKey);
    const n=Number(day),score=Number(best);
    const dayValid=day===null||day.trim()!==""&&Number.isSafeInteger(n)&&n>0;
    const bestValid=best===null||best.trim()!==""&&Number.isFinite(score)&&score>=0;
    if(!dayValid||!bestValid||!readStockRecord(stock).ok)return {kind:"blocked",day:null};
    if(day===null&&best===null&&stock===null)return {kind:"fresh",day:null};
    return {kind:"saved",day:day===null?null:n};
  }catch{return {kind:"unknown",day:null};}
}
