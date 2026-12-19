import * as T from "three";
import type { SelfServeSnack } from "./foodRoute";

const up = new T.Vector3(0,1,0), zAxis = new T.Vector3(0,0,1);
const STAND_X = 2.38, STAND_Z = -1.032, STREET_Z = -1.29;
const TAKE = 0.99, APPROACH = 0.75;
const SIDE_SAUCES = [
  ["suka","suka-liquid"],
  ["matamis","matamis-liquid"],
] as const;
export type SideServeSauceId=typeof SIDE_SAUCES[number][0];
export type SideServeDip={id:SideServeSauceId,point:T.Vector3};

export function chooseSideServeDip(condiments:T.Object3D,kind:SelfServeSnack,
  day:number,sideIndex:number,hasFill:(id:SideServeSauceId)=>boolean=()=>true):SideServeDip|null {
  if(kind!=="Fish balls"||!Number.isSafeInteger(day)||day<1||
     !Number.isSafeInteger(sideIndex)||sideIndex<0)return null;
  const length=SIDE_SAUCES.length;
  const first=((day-1)%length+Math.floor(sideIndex/2)%length)%length;
  for(let i=0;i<length;i++){
    const [id,name]=SIDE_SAUCES[(first+i)%length];
    const jarLiquid=condiments.getObjectByName(name);
    if(!jarLiquid||!hasFill(id))continue;
    const point=jarLiquid.localToWorld(new T.Vector3(-.018,0,-.047));
    if(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z))return {id,point};
  }
  return null;
}

export function readSideServeLiquid(condiments:T.Object3D,kind:SelfServeSnack,
  day:number,sideIndex:number):T.Vector3|null {
  return chooseSideServeDip(condiments,kind,day,sideIndex)?.point??null;
}
const READY_SWEEP = 2.59, READY_TURON = 1.58;
const SETTLED_FISH = 3.24, SETTLED_TURON = 2.23;
const DISPLAY_POINT = new T.Vector3(2.56,1.089,-.654);
const SKEWER_TIP = new T.Vector3(0,0,-.319);
const smooth=(t:number)=>(t=T.MathUtils.clamp(t,0,1))*t*(3-2*t);
const unit=(t:number,a:number,b:number)=>T.MathUtils.clamp((t-a)/(b-a),0,1);
const angle=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

export type SelfServeFrame={
  beat:"approach"|"take"|"lift"|"dip"|"withdraw"|"return"|"ready",
  actorWorld:T.Vector3, yaw:number, speed:number,
  gripWorld:T.Vector3, reachWeight:number, carrying:boolean, ready:boolean,
  restFoodWorld:T.Vector3, foodRotation:T.Quaternion,
  localGrip:T.Vector3, foodScale:number,
};

// Hand placement comes from the actual cast rig, not the requested grip.
export function hasSideServeDipContact(frame:SelfServeFrame,actualGrip:T.Vector3,liquid:T.Vector3):boolean {
  if(frame.beat!=="dip"||!frame.carrying)return false;
  const tip=SKEWER_TIP.clone().sub(frame.localGrip).multiplyScalar(frame.foodScale)
    .applyQuaternion(frame.foodRotation).add(actualGrip);
  return tip.distanceToSquared(liquid)<=.0225*.0225;
}

// The liquid is inside the decorative condiment group (Y=1 in the current cart).
// Customers stay on the street in front of the cart, not in the bench gap.
export function createSideServeMotion(kind:SelfServeSnack, queuePosition:T.Vector3, queueYaw:number,
  actorScale:number, liquidWorld:T.Vector3|null, reduced:boolean, localBottom?:number) {
  const fish=kind==="Fish balls";
  const dips=fish&&liquidWorld!==null;
  // Fish keeps its original opportunity clock even if the visual anchor is absent.
  const readyAt=fish?READY_SWEEP:READY_TURON;
  const settledAt=fish?SETTLED_FISH:SETTLED_TURON;
  const start=queuePosition.clone();
  const street=new T.Vector3(STAND_X,start.y,STREET_Z),stand=new T.Vector3(STAND_X,start.y,STAND_Z);
  const restFoodWorld=DISPLAY_POINT.clone();
  const foodScale=fish?1.04:1;
  // Keep the selected model physically supported on the matching plate top.
  restFoodWorld.y=1.0275-(localBottom??(fish?-.08:-.13))*foodScale+.002;
  const localGrip=fish?new T.Vector3(0,0,.543):new T.Vector3(.14,-.026,0);
  const onTray=new T.Quaternion().setFromAxisAngle(up,fish?Math.PI/2:0);
  const pickGrip=localGrip.clone().multiplyScalar(foodScale).applyQuaternion(onTray).add(restFoodWorld);
  // A missing jar has no dip; this fallback only keeps unused math finite.
  const liquid=liquidWorld?.clone()??restFoodWorld.clone();
  const dipStand=new T.Vector3(liquid.x-.20,start.y,-1.60);
  const exitLane=new T.Vector3(STAND_X,start.y,dipStand.z);
  const lateralYaw=Math.atan2(dipStand.x-exitLane.x,dipStand.z-exitLane.z);
  // Point the skewer from the actual jar toward the customer's working hand.
  // Preserve a steep angle to clear the glass rim when the jar moves.
  const gripDirection=new T.Vector3(dipStand.x+.20,liquid.y+.40,dipStand.z+.06).sub(liquid);
  gripDirection.y=Math.max(gripDirection.y,.42*Math.hypot(gripDirection.x,gripDirection.z));
  const dipTurn=new T.Quaternion().setFromUnitVectors(zAxis,gripDirection.normalize());
  const toGrip=localGrip.clone().sub(SKEWER_TIP).multiplyScalar(foodScale).applyQuaternion(dipTurn);
  const dipGrip=liquid.clone().add(toGrip);
  const aboveGrip=dipGrip.clone().add(new T.Vector3(0,.13,-.023));
  const clearPickup=pickGrip.clone().add(new T.Vector3(0,.25,-.07));
  const departYaw=Math.atan2(street.x-start.x,street.z-start.z);
  const returnYaw=Math.atan2(start.x-street.x,start.z-street.z);
  const actorWorld=new T.Vector3(),gripWorld=new T.Vector3();
  const foodRotation=new T.Quaternion(),carryRotation=new T.Quaternion();
  const carryGoal=new T.Vector3();
  const frame:SelfServeFrame={beat:"approach",actorWorld,yaw:queueYaw,speed:0,
    gripWorld,reachWeight:0,carrying:false,ready:false,restFoodWorld,
    foodRotation,localGrip,foodScale};
  function carry() {
    carryGoal.set(.325,1.125,.265).multiplyScalar(actorScale).applyAxisAngle(up,frame.yaw).add(actorWorld);
    carryRotation.setFromAxisAngle(up,frame.yaw+(fish?Math.PI-.25:.27));
  }
  function walk(a:T.Vector3,b:T.Vector3,u:number,yaw:number) {
    actorWorld.lerpVectors(a,b,smooth(u));
    frame.yaw=yaw;
    frame.speed=Math.pow(Math.sin(Math.PI*u),.48);
  }
  function sample(elapsed:number):SelfServeFrame {
    const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
    frame.speed=0;frame.reachWeight=0;frame.carrying=false;frame.ready=reduced||t>=readyAt;
    frame.yaw=0;actorWorld.copy(stand);
    foodRotation.copy(onTray);gripWorld.copy(pickGrip);
    if(reduced||t>=settledAt) {
      frame.beat="ready";frame.ready=frame.carrying=true;frame.reachWeight=1;
      actorWorld.copy(start);frame.yaw=queueYaw;carry();
      gripWorld.copy(carryGoal);foodRotation.copy(carryRotation);
    } else if(t<.59) {
      const u=unit(t,0,.59);
      frame.beat="approach";
      walk(start,street,u,angle(angle(queueYaw,departYaw,smooth(u/.24)),0,smooth((u-.73)/.27)));
      frame.speed*=.86;
    } else if(t<APPROACH) {
      frame.beat="approach"; walk(street,stand,unit(t,.59,APPROACH),0);
      frame.speed*=.42; // the final small step stays clear of the front apron
    } else if(t<TAKE) {
      frame.beat="take";frame.reachWeight=smooth(unit(t,APPROACH,TAKE));
    } else if(dips && t<2.25) {
      frame.reachWeight=1;frame.carrying=true;
      if(t<1.14) {
        const u=unit(t,TAKE,1.14);
        frame.beat="lift";walk(stand,exitLane,u,0);
        gripWorld.lerpVectors(pickGrip,clearPickup,smooth(u));
        gripWorld.z+=actorWorld.z-stand.z;
        foodRotation.copy(onTray);
      } else if(t<1.72) {
        const u=unit(t,1.14,1.72);
        frame.beat="lift";
        walk(exitLane,dipStand,u,angle(angle(0,lateralYaw,smooth(u/.22)),0,smooth((u-.72)/.28)));
        carry();
        const lowered=1-smooth((u-.72)/.28);
        gripWorld.copy(carryGoal);gripWorld.y+=.12*lowered;
        const finishLift=smooth(u/.23);
        gripWorld.x=T.MathUtils.lerp(clearPickup.x,gripWorld.x,finishLift);
        gripWorld.y=T.MathUtils.lerp(clearPickup.y,gripWorld.y,finishLift);
        gripWorld.z=T.MathUtils.lerp(clearPickup.z+exitLane.z-stand.z,gripWorld.z,finishLift);
        gripWorld.lerp(aboveGrip,smooth((u-.72)/.28));
        foodRotation.copy(onTray).slerp(carryRotation,smooth(u/.18)).slerp(dipTurn,smooth((u-.72)/.28));
      } else {
        actorWorld.copy(dipStand);
        if(t<2.02) {
          frame.beat="dip";gripWorld.lerpVectors(aboveGrip,dipGrip,smooth(unit(t,1.72,1.91)));
          foodRotation.copy(dipTurn);
        } else if(t<2.16) {
          frame.beat="withdraw";
          gripWorld.lerpVectors(dipGrip,aboveGrip,smooth(unit(t,2.02,2.16)));
          foodRotation.copy(dipTurn);
        } else {
          const u=smooth(unit(t,2.16,2.25));carry();
          frame.beat="withdraw";gripWorld.lerpVectors(aboveGrip,carryGoal,u);
          foodRotation.copy(dipTurn).slerp(carryRotation,u);
        }
      }
    } else if(!dips && t<(fish?2.25:1.24)) {
      const u=smooth(unit(t,TAKE,1.24));carry();
      frame.beat="lift";frame.carrying=true;frame.reachWeight=1;
      gripWorld.lerpVectors(pickGrip,carryGoal,u);foodRotation.copy(onTray).slerp(carryRotation,u);
    } else {
      const first=fish?2.25:1.24, turned=first+.12, mid=first+.34;
      frame.beat="return";frame.carrying=true;frame.reachWeight=1;
      if(dips) {
        const u=unit(t,first,settledAt);
        const exitYaw=Math.atan2(start.x-dipStand.x,start.z-dipStand.z);
        walk(dipStand,start,u,angle(angle(0,exitYaw,smooth(u/.16)),queueYaw,smooth((u-.72)/.28)));
        frame.speed*=.90;
      } else if(t<turned) {
        // Turn planted before taking the short step away from the cart.
        frame.yaw=-Math.PI*smooth(unit(t,first,turned));
      } else if(t<mid) {
        const u=unit(t,turned,mid);
        walk(stand,street,u,angle(-Math.PI,returnYaw,smooth((u-.55)/.45)));
        frame.speed*=.64;
      } else {
        const u=unit(t,mid,settledAt);
        walk(street,start,u,angle(returnYaw,queueYaw,smooth((u-.72)/.28)));
        frame.speed*=.86;
      }
      carry();gripWorld.copy(carryGoal);foodRotation.copy(carryRotation);
    }
    // The public apron is a short-step zone: the existing full walk cycle would
    // swing the outside heel into the fascia during the first retreat step.
    frame.speed*=T.MathUtils.lerp(.06,1,smooth((-actorWorld.z-1.00)/.36));
    return frame;
  }
  return {sample};
}
