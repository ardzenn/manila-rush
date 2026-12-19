import * as T from "three";

export const BUKO_PANDAN_PRICE = 15;
export const BUKO_COOLER_NAME = "Player bench cooler";
export const BUKO_PICKUP = Object.freeze({x:-1.62,y:1.035,z:1.985});
export const BUKO_LABEL = Object.freeze({x:-1.66,y:1.285,z:1.91});
const POUR_TIME=.88;
const CUP_TOP=.145;
const NOZZLE_NAME="buko-pandan-spout";
const LEGACY_NOZZLE_LOCAL=new T.Vector3(-2.69,.222,.41);

export type BukoState="off"|"requested"|"pouring"|"ready"|"delivered"|"settled";

export function createBukoCheckout() {
  let state:BukoState="off", elapsed=0;
  const readyToPay=()=>state==="off"||state==="delivered";
  return {
    readyToPay,
    get state(){return state;},
    get elapsed(){return elapsed;},
    reset(requested=false){state=requested?"requested":"off";elapsed=0;},
    pour(reduced:boolean){
      if(state!=="requested")return false;
      state=reduced?"ready":"pouring";elapsed=reduced?POUR_TIME:0;
      return true;
    },
    update(dt:number){
      if(state!=="pouring"||!Number.isFinite(dt)||dt<=0)return;
      elapsed=Math.min(POUR_TIME,elapsed+dt);
      if(elapsed>=POUR_TIME)state="ready";
    },
    handOver(){
      if(state!=="ready")return false;
      state="delivered";
      return true;
    },
    takePayment():number|null{
      // null is not a zero-priced charge: a required item is missing, or this sale was already settled.
      if(!readyToPay())return null;
      const extra=state==="delivered"?BUKO_PANDAN_PRICE:0;
      state="settled";
      return extra;
    },
  };
}

/** Portable counter service; uses the existing cooler mount, not a new dispenser. */
export function createBukoPandan(scene:T.Scene,cooler:T.Object3D|undefined) {
  const checkout=createBukoCheckout();
  const coolerSpout=cooler?.getObjectByName(NOZZLE_NAME);
  const root=new T.Group();root.name="Buko Pandan service";root.visible=false;
  scene.add(root);
  const cup=new T.Group();cup.name="Buko Pandan cup";root.add(cup);
  const geometries:T.BufferGeometry[]=[], materials:T.Material[]=[];
  const baseMaterial=new T.MeshStandardMaterial({color:0xd8e2dc,transparent:true,opacity:.54,roughness:.28});
  const wall=new T.MeshStandardMaterial({color:0xd9fff3,transparent:true,opacity:.35,roughness:.27,
    side:T.DoubleSide,depthWrite:false});
  const rimMaterial=new T.MeshStandardMaterial({color:0xf6fff9,roughness:.39});
  const pandan=new T.MeshStandardMaterial({color:0x92c68d,roughness:.53});
  const paleJelly=new T.MeshStandardMaterial({color:0xdcedb1,roughness:.59});
  const greenJelly=new T.MeshStandardMaterial({color:0x387f51,roughness:.51});
  const rubber=new T.MeshStandardMaterial({color:0x33545a,roughness:.87});
  materials.push(baseMaterial,wall,rimMaterial,pandan,paleJelly,greenJelly,rubber);
  const mesh=(g:T.BufferGeometry,m:T.Material,parent= cup)=>{
    geometries.push(g);const o=new T.Mesh(g,m);parent.add(o);return o;
  };
  const floor=mesh(new T.CylinderGeometry(.073,.069,.011,20),baseMaterial);
  floor.position.y=.006;
  const glass=mesh(new T.CylinderGeometry(.097,.073,CUP_TOP,24,1,true),wall);
  glass.position.y=CUP_TOP/2+.005;
  const rim=mesh(new T.TorusGeometry(.097,.005,6,24).rotateX(Math.PI/2),rimMaterial);
  rim.position.y=CUP_TOP+.004;
  const drink=mesh(new T.CylinderGeometry(.087,.070,1,24),pandan);
  const pieces:T.Mesh[]=Array.from({length:8},(_,i)=>{
    const a=2.399963*i, r=.018+.017*(i%4);
    const bit=mesh(new T.BoxGeometry(.021,.019,.021),i%3===0?greenJelly:paleJelly);
    bit.position.set(Math.cos(a)*r,.022+(i%3)*.021,Math.sin(a)*r);
    bit.rotation.set(.24+(i%2)*.22,a,.1*(i%3));return bit;
  });
  const pad=mesh(new T.CylinderGeometry(.16,.17,.015,24).scale(1,1,.81),rubber,root);
  pad.position.set(BUKO_PICKUP.x,1.015,BUKO_PICKUP.z);
  const stream=mesh(new T.CylinderGeometry(.012,.011,1,10),pandan,root);
  const tray=new T.Vector3(BUKO_PICKUP.x,BUKO_PICKUP.y,BUKO_PICKUP.z);
  const nozzle=new T.Vector3(),below=new T.Vector3(),held=new T.Vector3();
  const served=new T.Vector3(-.29,1.51,-.65);
  let disposed=false;

  function setFill(fraction:number){
    const height=.106*fraction;
    drink.visible=height>.001;
    drink.scale.y=height;
    drink.position.y=.014+height/2;
    pieces.forEach(p=>{p.visible=p.position.y+.009<=.014+height;});
  }

  return {
    get available(){return !!cooler&&!disposed;},
    get state(){return checkout.state;},
    readyToPay(){return !disposed&&checkout.readyToPay();},
    reset(requested=false){
      checkout.reset(requested&&!!cooler&&!disposed);root.visible=false;
    },
    beginPour(reduced:boolean){return !!cooler&&!disposed&&checkout.pour(reduced);},
    update(dt:number, serving:boolean, heldWorld:T.Vector3|null){
      if(disposed)return;
      checkout.update(dt);
      const state=checkout.state;
      root.visible=serving&&state!=="off"&&state!=="settled";
      if(!root.visible)return;
      pad.visible=state!=="delivered";
      stream.visible=false;
      if(state==="pouring"&&cooler){
        if(coolerSpout)coolerSpout.getWorldPosition(nozzle);
        else cooler.localToWorld(nozzle.copy(LEGACY_NOZZLE_LOCAL));
        scene.worldToLocal(nozzle);
        below.copy(nozzle);below.y-=CUP_TOP+.011;
        const t=checkout.elapsed;
        const travel=t<.24?T.MathUtils.smoothstep(t,0,.24):T.MathUtils.smoothstep(t,.57,POUR_TIME);
        if(t<.24)cup.position.lerpVectors(tray,below,travel);
        else if(t<.57)cup.position.copy(below);
        else cup.position.lerpVectors(below,tray,travel);
        if(t<.24||t>=.57)cup.position.y+=.20*Math.sin(travel*Math.PI);
        const filled=T.MathUtils.smoothstep(t,.24,.57);setFill(filled);
        if(t>=.26&&t<.55){
          const surface=below.y+.014+.106*filled;
          stream.visible=true;
          stream.scale.y=Math.max(.01,nozzle.y-surface);
          stream.position.set(nozzle.x,(surface+nozzle.y)*.5,nozzle.z);
        }
      }else if(state==="delivered"){
        cup.position.copy(served);setFill(1);
      }else if(state==="ready"&&heldWorld){
        held.copy(heldWorld);cup.position.copy(held);setFill(1);
      }else{
        cup.position.copy(tray);setFill(state==="ready"?1:0);
      }
    },
    handOver(){return !disposed&&checkout.handOver();},
    takePayment(){
      if(disposed)return null;
      const extra=checkout.takePayment();
      if(extra!==null)root.visible=false;
      return extra;
    },
    dispose(){
      if(disposed)return;
      disposed=true;root.removeFromParent();
      for(const g of geometries)g.dispose();
      for(const m of materials)m.dispose();
    },
  };
}
