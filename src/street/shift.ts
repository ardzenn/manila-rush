export const hazards = {
  snatch:{title:"Hands in the food tray!",action:"Guard food",cost:0,save:"Uy! Hands off the snacks!",miss:"Stolen batch!"},
  thief: {title:"A thief is reaching for the till!",action:"Lock till",cost:25,save:"Till locked. Cash safe!",miss:"The thief got away"},
  heat: {title:"Burner overheating!",action:"Turn down heat",cost:10,save:"Heat under control!",miss:"Burnt batch"},
  rain: {title:"Downpour! Protect the food.",action:"Pull tarp",cost:15,save:"Stock kept dry!",miss:"Wet ingredients"}
} as const;
export type Hazard=keyof typeof hazards;
export class Shift{
  elapsed=0;
  sales=0;
  served=0;
  lost=0;
  stopped=0;
  index=0;
  incident:Hazard|null=null;
  remaining=0;
  patience=0;
  order=0;
  streak=0;
  readonly events: Hazard[];
  readonly duration:number;
  readonly day:number;
  constructor(day:number){
    this.day=day;
    this.events=day%2 ? ["thief","heat","rain","snatch"] : ["rain","thief","heat","snatch"];
    this.duration=Math.max(3.4,6-.22*(day-1));
    this.patience=this.limit;
  }
  get limit(){return Math.max(10,18-(this.day-1)*.7)}
  get left(){return Math.max(0,60-this.elapsed)}
  get quota(){return Math.min(180,60+10*(this.day-1))}
  tick(dt:number,waiting:boolean){
    this.elapsed+=dt;
    if(this.left<=0)return;
    if(this.incident){
      this.remaining-=dt;
      if(this.remaining<=0)return this.resolve(false);
    }else if(this.elapsed>=[10,24,38,50][this.index]){
      this.incident=this.events[this.index++];
      this.remaining=this.duration;
    }
    if(waiting && !this.incident)this.patience=Math.max(0,this.patience-dt);
  }
  resolve(prevented:boolean){
    if(!this.incident)return;
    const event=hazards[this.incident];
    this.incident=null;
    if(prevented){this.stopped++;return event.save;}
    const loss=Math.min(this.sales,event.cost);
    this.sales-=loss;
    this.streak=0;
    return loss ? event.miss+" · −₱"+loss : event.miss;
  }
  advance(){
    this.order++;
    this.patience=this.limit;
  }
  sell(price:number,perfect:boolean){
    this.served++;
    this.streak=perfect?this.streak+1:0;
    const amount=price+(perfect?10:0)+(this.streak>=3?5:0);
    this.sales+=amount;
    return amount;
  }
}
