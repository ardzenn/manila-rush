type ReturnSnapshot={phase:string;layoutOpen:boolean;layoutSaved:boolean;durable:boolean;
  rawStock:string|null;day:number;best:number};
type SavedView={stock:string|null;day:string|null;best:string|null};

export function mayReturnToRushMenu(s:ReturnSnapshot,read:()=>SavedView):boolean{
  if((s.phase!=="intro"&&s.phase!=="over")||s.layoutOpen||!s.layoutSaved||!s.durable)return false;
  try{
    const saved=read();
    if(saved.stock!==s.rawStock)return false;
    return s.phase==="intro"||
      saved.stock!==null&&saved.day===String(s.day)&&saved.best===String(s.best);
  }catch{return false;}
}
