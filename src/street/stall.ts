import {basket,createPlayerDipBowl,PLAYER_DIP_SLOTS} from "./bites";
import {
  DEFAULT_STALL_LAYOUT,PLAYER_SAUCE_IDS,PLAYER_SAUCE_LABELS,STALL_LAYOUT_KEY,loadStallLayout,
  mayArrangeStall,swapStallSlots,type SlotGroup,type StallLayout,
} from "./stall-layout";
import {createCountedTray,type CountedFood} from "./counted-tray";
import {mountFoodGuide} from "./food-guide";
import {createFriesSkewerPortion} from "./friesSkewer";
import {createFriesPrepHolder,FRIES_PREP} from "./friesPrepHolder";
import {createFriesPowderVfx} from "./friesPowderVfx";
import {createFriesKetchup,createPowderCanisters} from "./friesToppings";
import {FRIES_FLAVORS,FRIES_FLAVOR_LABELS,friesFlavorForOrder,acceptsFriesFlavor,type FriesFlavor} from "./fries-flavors";
import {FRIES_FOOD_INDEX,FRIES_POWDER_ANCHOR,FRIES_POWDER_APPLIED_EVENT,needsFriesPowder,selfServeSnackAt,type FriesPowderAppliedDetail} from "./foodRoute";
import * as T from "three";
import { createMarket } from "./market";
import {createDistrictPlacard,districtIndex,districts} from "./district-placard";
import { createCart } from "./cart";
import {customerLine,customerOrderText,customerSelfServeLine} from "./customer-dialogue";
import { createStick } from "./merienda";
import { createCondiments } from "./condiments";
import { BUKO_COOLER_NAME,BUKO_LABEL,BUKO_PANDAN_PRICE,BUKO_PICKUP,createBukoPandan } from "./bukoPandan";
import { CONDIMENT_LABELS,createCondimentLevels,customerCondiment,type CondimentId } from "./condiment-levels";
import { mountRefillDrawer,type RefillTarget } from "./refill-drawer";
import {createPlayerRefillDrawer,REFILL_DRAWER_FOCUS,REFILL_DRAWER_NAMES,type RefillDrawerPackId} from "./playerRefillDrawer";
import {chooseSideServeDip,createSideServeMotion,hasSideServeDipContact,type SideServeDip} from "./selfServeMotion";
import {createBench,createLine,MAIN_COUNTER,PUBLIC_COUNTER} from "./service";
import {Shift,hazards} from "./shift";
import { FRYER_FOOD_IDS, SELF_SERVE_FOOD_IDS, purchaseRestock,
  settleClosedShift, takeOneFood } from "./food-stock";
import type { StockEconomy } from "./food-stock";
import {dayKey,storeKey,stockKey,stockSpecs,readStockRecord} from "./profile-config";
import {mayReturnToRushMenu} from "./return-to-menu";
import { createJeepney } from "./jeepney";
import { AudioSystem } from "../systems/AudioSystem";
import {createKikiamPortion,setKikiamLook} from "./kikiam";
import {createCartLiquids} from "./cart-liquid-motion";
import "./market.css";
import {mountObjectLabels} from "./object-hover-labels";
import "./object-hover-labels.css";
import "./customer-queue.css";
import "./counter-hud.css";
import "./supplier-shop.css";

const foods = ["Fish balls","Kwek-kwek","Isaw","Fries","Kikiam"];
const KIKIAM_INDEX=4;
const prices = [10,20,15,25,15];
const sauces = PLAYER_SAUCE_IDS.map(id=>PLAYER_SAUCE_LABELS[id]);
const cartWidthScale=1.14;
const lanes = [-2.8,-1.4,0,1.4,2.8];
const trayDepth = -.08;
const stockNames = [...foods,"Turon"];
type Phase = "intro"|"choose"|"cook"|"dip"|"season"|"plate"|"serve"|"over";

export async function startStall(options: {sound?:boolean;reduceMotion?:boolean;continueFromMenu?:boolean;onSoundChanged?:(sound:boolean)=>void;
  onReturnToMenu?:()=>void}={}){
  await document.fonts.load('24px "Lilita One"');
  const canvas=document.createElement("canvas");
  const gl=canvas.getContext("webgl2",{powerPreference:"high-performance",antialias:true});
  if(!gl)throw new Error("Requires WebGL 2");
  const renderer=new T.WebGLRenderer({canvas,context:gl});
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const info=gl.getExtension("WEBGL_debug_renderer_info");
  const low=info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(38,1,.08,65);
  let cartLayout=DEFAULT_STALL_LAYOUT;
  try{cartLayout=loadStallLayout(localStorage.getItem(STALL_LAYOUT_KEY));}catch{/* Session-only layout. */}
  scene.background=new T.Color(0xa8b7b9);
  scene.fog=new T.FogExp2(0xb1b5ae,.034);
  const audio=new AudioSystem();
  audio.setMuted(options.sound===false);
  const reduced=options.reduceMotion===true||matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cartLiquids=createCartLiquids(scene,reduced);
  const sun=new T.DirectionalLight(0xffe9ce,2.12);
  sun.position.set(-6,8,4);
  if (!low) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 40 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.02;

  }
  const rim=new T.DirectionalLight(0xd4e5f3,.66);
  rim.position.set(4,4,-6);
  scene.add(sun,rim,new T.HemisphereLight(0xe8eff4,0x9d8978,.84));
  const cart=createCart(), market=createMarket();
  // The vendor sees the stainless work surface, not the sign on the public side.
  cart.rotation.y=Math.PI;cart.scale.x=cartWidthScale;
  const queue=createLine(scene), bench=createBench(scene,cartWidthScale);
  const condiments=createCondiments();
  const playerRefillDrawer=createPlayerRefillDrawer();
  let refillDrawerOpen=false;
  let refillCarryId:string|null=null,refillCarry:T.Object3D|null=null;
  scene.add(cart,market,condiments,playerRefillDrawer.root);
  const districtPlacard=createDistrictPlacard();
  market.add(districtPlacard.sign);
  const buko=createBukoPandan(scene,condiments.getObjectByName(BUKO_COOLER_NAME));
  const jeep=createJeepney(); const jeepWheels=jeep.children.filter(c=>c.name.startsWith("wheel-"));
  jeep.position.set(-4,0,-5.4);
  scene.add(jeep);
  jeep.scale.setScalar(.9);
  const countedTrays=lanes.map((x,i)=>{
    const id:CountedFood=FRYER_FOOD_IDS[i];
    const spec=stockSpecs.find(item=>item.id===id);
    if(!spec)throw new Error("Missing stock spec for "+id);
    const tray=createCountedTray(id,spec.cap);
    tray.root.scale.x=.73;tray.root.position.set(x,1.01,trayDepth);scene.add(tray.root);
    return tray;
  });
  const trays=countedTrays.map(tray=>tray.root);
  const friesSkewer=createFriesSkewerPortion();
  const friesHolder=createFriesPrepHolder();
  const prepRotation=new T.Quaternion().setFromEuler(new T.Euler(0,FRIES_PREP.portionYaw,FRIES_PREP.portionTilt,"ZYX"));
  scene.add(friesHolder.root);
  const sticks=lanes.map((_,i)=>{
    const stick=i===KIKIAM_INDEX?createKikiamPortion():i===FRIES_FOOD_INDEX?friesSkewer.root:createStick(i);stick.visible=false;scene.add(stick);return stick;
  });
  // Ground the props with a soft contact patch in the diffuse light under the tarp.
  const patch=document.createElement("canvas");
  patch.width=patch.height=64;
  const brush=patch.getContext("2d")!;
  const grad=brush.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,"#1b0d0baf");grad.addColorStop(1,"#251d2000");
  brush.fillStyle=grad;brush.fillRect(0,0,64,64);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(patch),transparent:true,depthWrite:false});
  function shadow(root:T.Group,w:number,h:number,y:number){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.rotation.x=-Math.PI/2;m.position.y=y;root.add(m);
  }
  trays.forEach(t=>shadow(t,1.54,1.12,-.006));
  queue.actors.forEach(a=>shadow(a.root,1.8,1,.012));shadow(jeep,7,3,.018);

  shadow(cart,9,3.2,.018);
  const vaporCanvas=document.createElement("canvas");
  vaporCanvas.width=vaporCanvas.height=64;
  const vaporBrush=vaporCanvas.getContext("2d")!;
  const haze=vaporBrush.createRadialGradient(32,32,0,32,32,32);
  haze.addColorStop(0,"#fffcec");haze.addColorStop(1,"#fffcec00");
  vaporBrush.fillStyle=haze;vaporBrush.fillRect(0,0,64,64);
  const mist=new T.CanvasTexture(vaporCanvas);
  // Painted 2D wisps, kept separate from the radial lamp glow.
  const steamCanvas=document.createElement("canvas");steamCanvas.width=steamCanvas.height=128;
  const steamBrush=steamCanvas.getContext("2d")!,soft=steamBrush.createRadialGradient(64,70,3,64,64,62);
  soft.addColorStop(0,"rgba(255,244,220,0.42)");soft.addColorStop(1,"rgba(255,244,220,0)");steamBrush.fillStyle=soft;steamBrush.fillRect(0,0,128,128);
  steamBrush.lineCap="round";for(const [x,a,w] of [[-19,.38,8],[0,.56,10],[17,.3,6]]){steamBrush.strokeStyle=`rgba(255,248,232,${a})`;steamBrush.lineWidth=w;steamBrush.beginPath();steamBrush.moveTo(64+x,112);steamBrush.bezierCurveTo(35+x,84,94+x,64,57+x,22);steamBrush.stroke();}
  const steamMap=new T.CanvasTexture(steamCanvas);
  const steam=Array.from({length:reduced?0:12},()=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map:steamMap,transparent:true,depthWrite:false}));
    scene.add(puff);return puff;
  });
  for(const side of [-1,1]){
    const glow=new T.Sprite(new T.SpriteMaterial({map:mist,color:0xffc997,opacity:.25,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    glow.position.set(side*1.86*cartWidthScale,2.73,.53);glow.scale.setScalar(.94);scene.add(glow);
  }
  // The cart is lit by its own lamps. Keep the shaded storefronts behind it a stop darker.
  market.traverse(o=>{
    if(o instanceof T.Mesh && !Array.isArray(o.material))o.material.color.multiplyScalar(.61);
  });
  const fryer=basket();fryer.position.set(0,1.35,1.39);
  const sauceBowls=PLAYER_SAUCE_IDS.map((_,i)=>createPlayerDipBowl(i));
  scene.add(fryer,...sauceBowls);
  const app=document.querySelector<HTMLElement>("#app")!;
  app.innerHTML=`<main id="merienda">
    <header><div class="logotype">MANILA <span>RUSH</span></div>
      <nav><button id="layout-open" type="button" aria-haspopup="dialog" aria-controls="stall-layout">Arrange cart</button><button id="mute">Sound on</button><button id="hold" hidden>Pause</button><button id="return-main-menu" type="button" hidden>Main menu</button></nav>
    </header>
    <aside hidden><b id="receipt"></b><div id="totals"><span id="earnings"></span><span id="left"></span></div><div id="served"></div></aside>
    <div id="speech" aria-live="polite"><b></b><strong></strong><small id="buko-request" hidden></small><div><i></i></div></div>
    <div id="queued-order" role="status" aria-live="polite" aria-atomic="true" hidden><span></span><strong></strong></div>
    <button id="danger" hidden><b></b><span></span><i></i></button>
    <output id="news" hidden></output>
    <div id="prices"></div>
    <footer><div id="copy"><h1></h1><p id="prompt"></p></div>
    <div id="sauce" hidden><p></p><div id="track"><div id="zone"></div><div id="needle"></div></div></div>
    <button class="cta"></button></footer>
    <dialog id="stall-layout" aria-labelledby="layout-title" aria-describedby="layout-help">
      <h2 id="layout-title">Arrange cart</h2>
      <p id="layout-help">Pick two positions in the same group to swap them. Positions are numbered from left to right on your cart. Press Escape to close.</p>
      <fieldset class="layout-group"><legend>Food trays</legend><div class="layout-slots" id="layout-trays"></div></fieldset>
      <fieldset class="layout-group"><legend>Your sauce bowls</legend><div class="layout-slots" id="layout-sauces"></div></fieldset>
      <p>Fryer, grill, cooler, fries powder and customer self-serve stay in place.</p>
      <p id="customer-sauce-names">Customer sauce jars: Suka and Matamis.</p>
      <p id="layout-status" role="status" aria-live="polite"></p>
      <div class="layout-actions"><button id="layout-reset" type="button">Reset positions</button><button id="layout-close" type="button">Done</button></div>
    </dialog>
<dialog id="restock-shop" aria-labelledby="supply-title">
      <div class="supply-mast">
        <div><div class="supply-kicker">BAYANIHAN / WHOLESALE</div><h2 id="supply-title">Supplier truck</h2><p id="supply-location"></p></div>
        <svg viewBox="0 0 360 120" aria-hidden="true" focusable="false">
          <rect width="360" height="120" rx="10" fill="#304844"/>
          <path d="M0 87 15 45 83 26 103 50 153 26 175 45 249 23 272 53 323 28 360 55V120H0Z" fill="#536354"/>
          <path d="M0 92H360V120H0Z" fill="#263735"/><ellipse cx="192" cy="104" rx="141" ry="10" fill="#192b29"/>
          <path d="M66 96V40L83 27H249V95M249 63H294L318 85V97H66" fill="#858d76" stroke="#293d37" stroke-width="4"/>
          <path d="M78 43H241V89H78Z" fill="#2b3c34"/><path d="M82 50H236M82 56H236" stroke="#778276" opacity=".65"/>
          <path d="M255 68H291L302 81H255Z" fill="#b2c7be"/><path d="M73 92H315" stroke="#c59559" stroke-width="4"/>
          <g stroke="#583f2b" stroke-width="2"><path d="M93 69h43v20H93z" fill="#be9465"/><path d="M142 64h43v25h-43z" fill="#a88159"/><path d="M191 67h39v22h-39z" fill="#c9a476"/></g>
          <path d="M97 76h35m14-4h35m14 3h30" stroke="#805c3d" stroke-width="2"/><circle cx="111" cy="99" r="13" fill="#182927"/><circle cx="274" cy="99" r="13" fill="#182927"/><circle cx="111" cy="99" r="6" fill="#8e9c93"/><circle cx="274" cy="99" r="6" fill="#8e9c93"/>
        </svg>
      </div>
      <div class="supply-body">
        <section aria-label="Supplier shelves"><div class="supply-tabs" id="supply-categories" aria-label="Stock categories"></div><div id="restock-options"></div></section>
        <section class="supply-cart" aria-labelledby="supply-cart-title"><h3 id="supply-cart-title">Your delivery</h3><p id="restock-wallet"></p>
          <div id="supply-basket"></div><strong id="supply-total"></strong>
          <button id="supply-checkout" type="button">Load supplies</button>
          <output id="restock-receipt" role="status" aria-live="polite" aria-atomic="true"></output>
        </section>
      </div>
      <div class="supply-actions"><button id="supply-back" type="button">Back to stall</button><button id="supply-jump" type="button">Cart</button><button id="supply-open" type="button">Open stall</button></div>
    </dialog>
  </main>`;
  const get=(q:string)=>app.querySelector<HTMLElement>(q)!;
  const stage=get("#merienda"), cta=get(".cta"), meter=get("#sauce"), pause=get("#hold");
  const condimentLevels=createCondimentLevels();
  function refreshRefillDrawerPacks(){
    for(const supply of condimentLevels.listSupplies()){
      if(Object.hasOwn(REFILL_DRAWER_NAMES,supply.id))playerRefillDrawer.setPackAvailable(supply.id as RefillDrawerPackId,supply.count>0&&supply.id!==refillCarryId);
    }
  }
  const stopRefillDrawer=condimentLevels.subscribeSupply(refreshRefillDrawerPacks);
  refreshRefillDrawerPacks();
  const condimentRefill=mountRefillDrawer(stage,{
    packets:()=>condimentLevels.listSupplies().filter(s=>refillTargets().some(t=>t.id===s.id&&t.point())).map(s=>({
      id:s.id,label:s.label+(s.id.startsWith("customer:")?" (customer)":""),units:s.count,kind:s.id==="player:fryer-oil"?"bottle":"sachet",
      point:()=>{
        const source=playerRefillDrawer.packAnchor(s.id as RefillDrawerPackId);
        if(!source)return null;
        const p=source.getWorldPosition(new T.Vector3()),[x,y]=project(p.x,p.y,p.z);
        return {x,y};
      }
    })),
    targets:refillTargets,
    matches:(packet,target)=>packet===target,
    apply:(packet,target)=>{
      const result=condimentLevels.refillFromSupply(packet as CondimentId,target as CondimentId);
      if(result==="refilled"){
        const targetNames:Partial<Record<CondimentId,string>>={
          "customer:suka":"suka-liquid","customer:matamis":"matamis-liquid","player:ketchup":"player-ketchup",
          "player:barbecue":"refill-barbecue-canister","player:sour-cream":"refill-sour-cream-canister"
        };
        const at=targetNames[target as CondimentId];
        const mesh=at?scene.getObjectByName(at):undefined;
        const playerBowl=target==="player:suka"?0:target==="player:tamis"?1:-1;
        const liquidPoint=playerBowl>=0?sauceBowls[playerBowl].position.clone().setY(1.205):
          target==="player:fryer-oil"?new T.Vector3(0,1.355,1.39):mesh?.getWorldPosition(new T.Vector3());
        if(liquidPoint)cartLiquids.hit("refill",liquidPoint,time,
          target==="player:barbecue"?0xba7041:target==="player:sour-cream"?0xe7ddc5:0xe8bd7c);
      }
      const messages={refilled:"Container refilled.",full:"Already full. Nothing used.","not-empty":"Use what’s left first. Nothing used.",empty:"No refill packs left.","wrong-target":"Wrong container. Nothing used.",invalid:"That refill cannot be used."};
      return {ok:result==="refilled",message:messages[result]};
    },
    mayOpen:()=>!paused&&pointer<0&&!stage.querySelector("dialog[open]"),
    mayApply:()=>!paused&&pointer<0&&!stage.querySelector("dialog[open]"),
    onOpenChange:open=>{refillDrawerOpen=open;playerRefillDrawer.setOpen(open);updateRefillView();},
    onCarry:updateRefillCarry,
    carryPoint:()=>{
      if(!refillCarry)return null;
      const p=refillCarry.position,[x,y]=project(p.x,p.y,p.z);
      return {x,y};
    },
    onHover:id=>playerRefillDrawer.setHovered(id as RefillDrawerPackId|null)
  });
  const playerPowderId=(flavor:FriesFlavor):CondimentId=>flavor==="barbecue"?"player:barbecue":"player:sour-cream";
  const PLAYER_BOWL_IDS=["player:suka","player:tamis"] as const;
  let playerCondimentSerial=0;
  function consumePlayerCondiment(id:CondimentId){
    const result=condimentLevels.tryApply("player",playerCondimentSerial,id);
    if(result==="applied")return true;
    if(result==="empty"){
      notify("Container empty. Open the refill drawer, then try the same topping again.");
    }
    return false;
  }
  condimentRefill.setAvailable(false);
  stage.prepend(canvas);
  stage.classList.toggle("five-trays",lanes.length===5);
  const friesPowderVfx=createFriesPowderVfx(scene,stage,sticks[FRIES_FOOD_INDEX]);
  const ketchup=createFriesKetchup(sticks[FRIES_FOOD_INDEX]);
  const powderCanisters=createPowderCanisters();scene.add(powderCanisters.root);
  (import.meta as ImportMeta & {hot?: {dispose(callback:()=>void):void}}).hot?.dispose(()=>{ketchup.dispose();powderCanisters.dispose();condimentRefill.destroy();stopRefillDrawer();playerRefillDrawer.dispose();});
  (import.meta as ImportMeta & {hot?: {dispose(callback:()=>void):void}}).hot?.dispose(()=>{friesPowderVfx.dispose();friesSkewer.dispose();friesHolder.dispose();buko.dispose();});
  const speech=get("#speech"), danger=get("#danger"), news=get("#news");
  const bukoRequest=get("#buko-request");
  const queuedOrder=get("#queued-order"),queuedName=get("#queued-order span"),queuedFood=get("#queued-order strong");
  const layoutOpen=get("#layout-open"), layoutNote=get("#layout-status");
  const layoutDialog=app.querySelector<HTMLDialogElement>("#stall-layout")!;
  let phase:Phase="intro", paused=false, food=1, sauce=1, best=0;
  let goldenCuePlayed=false;
  let time=0,cookStart=0,servedAt=0,speed=1,lockedUntil=0,noticeUntil=0;
  let cooked=false;
  let requestedFriesFlavor:FriesFlavor="barbecue";
  const wantsFriesFlavor=()=>FRIES_FLAVOR_LABELS[requestedFriesFlavor];
  type MealOrder={serial:number;guest:typeof queue.line[number];food:number;sauce:number;flavor:FriesFlavor};
  let nextMeal:MealOrder|undefined,mainOpenedAt=0;
  let mainPayment:Pick<MealOrder,"serial"|"guest">|undefined;
  let orderPointStartedAt: number | null=null;
  let day=1;
  try {
    const saved=Number(localStorage.getItem(dayKey));
    if(Number.isSafeInteger(saved) && saved>0)day=saved;
  } catch { /* Play without storage. */ }
  const district=()=>districts[districtIndex(day)];
  districtPlacard.setDay(day);
  let stockMode:"durable"|"session"|"hold"="durable";
  let rawStock:string|null=null;
  try{rawStock=localStorage.getItem(stockKey);}catch{stockMode="session";}
  let economy:StockEconomy|null=null;
  try{
    const loaded=readStockRecord(rawStock);
    if(loaded.ok)economy=loaded.state; else stockMode="hold";
  }catch{stockMode="hold";}
  let runSerial=0;
  const stockPanel=app.querySelector<HTMLDialogElement>("#restock-shop")!,stockWallet=get("#restock-wallet"),stockReceipt=get("#restock-receipt"),stockOptions=get("#restock-options");
  function persistStock(state:StockEconomy){
    if(stockMode==="hold")return false;
    if(stockMode==="durable"){
      try{
        // Detect divergent state before a same-tab commit; this is not cross-tab locking.
        if(localStorage.getItem(stockKey)!==rawStock){stockMode="hold";return false;}
        const value=JSON.stringify(state);
        localStorage.setItem(stockKey,value);rawStock=value;
      }catch{return false;}
    }
    economy=state;return true;
  }
  function takeStock(id:string){
    if(!economy||stockMode==="hold")return false;
    const debit=takeOneFood(economy.stock,stockSpecs,id);
    if(!debit.ok)return false;
    economy={...economy,stock:debit.stock};refreshStockLabels();return true;
  }
  function acceptLoadFood(foodIndex:number){
    if(takeStock(FRYER_FOOD_IDS[foodIndex]))return true;
    notify(economy&&stockMode!=="hold"?"Sold out: "+foods[foodIndex]:"Stock unavailable.");
    return false;
  }
  function isRestockIntermission(){
    // A reload returns to the pre-shift screen, but does not erase the last completed shift.
    return phase==="over" || (phase==="intro" && (options.continueFromMenu||day>1||(economy?.lastClosedSerial??0)>0));
  }
  const categories=["All stock","Street snacks","Grill","Sides"] as const;
  const groups=["Street snacks","Street snacks","Grill","Sides","Street snacks","Sides"] as const;
  const foodColors=["#b68b5c","#bb592d","#895137","#bc9240","#a47250","#aa7c3e"];
  const delivery=new Map<string,number>();
  let category:(typeof categories)[number]="All stock";
  function emptyDelivery(){
    delivery.clear();
    stockReceipt.textContent="";
  }
  function orderTotal(){
    return stockSpecs.reduce((n,spec)=>n+spec.restockCost*(delivery.get(spec.id)??0),0);
  }
  function supplierOpen(){
    if(!isRestockIntermission()||stockPanel.open||layoutDialog.open)return;
    emptyDelivery();category="All stock";delete stockPanel.dataset.arrived;
    get("#supply-location").textContent=district()+" / Day "+day+" / Before opening";
    renderStockPanel();stockPanel.showModal();
  }
  function checkoutStock(){
    if(!isRestockIntermission()||!economy||stockMode==="hold"||!delivery.size)return;
    const previous=economy;
    let next=previous;
    for(const [id,units] of delivery){
      const r=purchaseRestock(next.stock,stockSpecs,{id,units,balance:next.balance,phase:"after-day"});
      if(!r.ok){stockReceipt.textContent=r.reason==="insufficient-funds"?"Not enough cash in the stall wallet.":"That order no longer fits in stock.";return;}
      next={...next,stock:r.stock,balance:r.balance};
    }
    if(!persistStock(next)){
      stockMode="hold";refreshStockLabels();renderStockPanel();
      stockReceipt.textContent="Could not save checkout. No supplies were charged.";return;
    }
    const units=[...delivery.values()].reduce((n,v)=>n+v,0);
    const paid=previous.balance-next.balance;
    emptyDelivery();refreshStockLabels();renderStockPanel();
    if(!reduced){delete stockPanel.dataset.arrived;stockPanel.offsetWidth;stockPanel.dataset.arrived="true";}
    stockReceipt.textContent=units+" added to stock / \u20b1"+paid+" paid. Your delivery is loaded.";
    audio.play("ding");
  }
  function renderStockPanel(){
    const current=document.activeElement as HTMLElement|null;
    const focusId=stockPanel.contains(current)?current?.dataset.supplyFocus:undefined;
    const eligible=economy!==null&&stockMode!=="hold"&&isRestockIntermission();
    const cats=get("#supply-categories"), basket=get("#supply-basket");
    const total=orderTotal();
    stockWallet.textContent=!eligible?"Stock unavailable; save unchanged.":"Wallet: \u20b1"+economy!.balance+(stockMode==="session"?" / session only":"");
    get("#supply-total").textContent="Cart total: \u20b1"+total;
    get("#supply-jump").textContent="Cart \u00b7 \u20b1"+total;
    (get("#supply-checkout") as HTMLButtonElement).disabled=!eligible||total===0||total>economy!.balance;
    (get("#supply-open") as HTMLButtonElement).disabled=!eligible||delivery.size>0;
    cats.replaceChildren();
    for(const c of categories){
      const b=document.createElement("button");b.type="button";b.textContent=c;
      b.dataset.supplyFocus="cat"+categories.indexOf(c);
      b.setAttribute("aria-pressed",String(c===category));
      b.onclick=()=>{category=c;renderStockPanel();};cats.append(b);
    }
    stockOptions.replaceChildren();
    basket.replaceChildren();
    if(delivery.size===0)basket.textContent="Nothing loaded yet. Pick stock from the shelves.";
    stockSpecs.forEach((spec,i)=>{
      const count=economy?.stock.quantities[spec.id]??0, selected=delivery.get(spec.id)??0;
      const title=stockNames[i], limit=spec.cap-count;
      if(category==="All stock"||category===groups[i]){
        const card=document.createElement("article");card.className="supply-item";
        card.innerHTML='<svg viewBox="0 0 94 40" aria-hidden="true"><path d="M6 21h82l-8 15H14Z" fill="#856646"/><path d="M12 19h70v8H12Z" fill="#a3855d"/><path d="M19 18l6-12h12l4 12m4 0 5-13h13l4 13m2 0 4-10h9l4 10" fill="'+foodColors[i]+'" stroke="#684e37" stroke-width="1"/></svg><strong></strong><small></small>';
        card.querySelector("strong")!.textContent=title;
        card.querySelector("small")!.textContent=count+"/"+spec.cap+" stocked / \u20b1"+spec.restockCost+" each";
        const b=document.createElement("button");b.type="button";b.dataset.stockId=spec.id;b.dataset.supplyFocus="add"+i;
        b.textContent=selected>=limit?"At capacity":"Add to cart"+(selected?" ("+selected+")":"");b.disabled=!eligible||selected>=limit;
        b.setAttribute("aria-label","Add "+title+" to cart");
        b.onclick=()=>{if(eligible&&selected<limit){delivery.set(spec.id,selected+1);stockReceipt.textContent="";renderStockPanel();}};card.append(b);stockOptions.append(card);
      }
      if(!selected)return;
      const line=document.createElement("div");line.className="supply-line";
      const copy=document.createElement("span");copy.textContent=title+" × "+selected+" / \u20b1"+selected*spec.restockCost;
      const remove=document.createElement("button");remove.type="button";remove.textContent="−";remove.dataset.supplyFocus="minus"+i;
      remove.setAttribute("aria-label","Remove one "+title);
      remove.onclick=()=>{if(selected>1)delivery.set(spec.id,selected-1);else delivery.delete(spec.id);stockReceipt.textContent="";renderStockPanel();};
      line.append(copy,remove);basket.append(line);
    });
    if(total>0&&eligible&&total>economy!.balance)stockReceipt.textContent="Cart exceeds the stall wallet by \u20b1"+(total-economy!.balance)+". Remove an item to continue.";
    else if(stockReceipt.textContent?.startsWith("Cart exceeds"))stockReceipt.textContent="";
    if(focusId&&stockPanel.open){
      const replacement=stockPanel.querySelector<HTMLButtonElement>('[data-supply-focus="'+focusId+'"]:not(:disabled)');
      (replacement??stockPanel.querySelector<HTMLButtonElement>("#supply-checkout:not(:disabled)")??get("#supply-back")).focus({preventScroll:true});
    }
  }
  get("#supply-jump").onclick=()=>{
    get(".supply-cart").scrollIntoView({block:"nearest",behavior:reduced?"instant":"smooth"});
    const first=stockPanel.querySelector<HTMLButtonElement>("#supply-checkout:not(:disabled)");
    first?.focus({preventScroll:true});
  };
  get("#supply-checkout").onclick=checkoutStock;
  get("#supply-back").onclick=()=>stockPanel.close();
  get("#supply-open").onclick=()=>{
    if(!stockPanel.open||delivery.size)return;
    stockPanel.close();begin();
  };
  stockPanel.addEventListener("close",()=>{emptyDelivery();if(mayArrangeStall(phase))cta.focus({preventScroll:true});});

  let shift=new Shift(day);
  let last=performance.now();
  try {best=Number(localStorage.getItem(storeKey))||0;}catch{ /* Local storage optional */ }
  const buttons=foods.map((name,i)=>{
    const el=document.createElement("button");
    el.type="button";el.className="ticket";
    const face=document.createElement("span"),title=document.createElement("b"),stock=document.createElement("span");
    face.className="ticket-face";title.className="ticket-name";stock.className="ticket-stock";
    title.textContent=name;stock.textContent="₱"+prices[i];
    face.append(title,stock);el.append(face);
    get("#prices").append(el);return el;
  });
  let selectedSlot:{group:SlotGroup;index:number}|null=null;
  const layoutButtons={
    trays:makeLayoutSlots("trays",FRYER_FOOD_IDS.length),
    sauces:makeLayoutSlots("sauces",PLAYER_SAUCE_IDS.length),
  };
  function makeLayoutSlots(group:SlotGroup, length:number){
    const row=get("#layout-"+group);
    row.style.setProperty("--slot-count",String(length));
    return Array.from({length},(_,index)=>{
      const button=document.createElement("button");
      button.type="button";button.className="layout-slot";
      const slot=document.createElement("small");slot.textContent=String(index+1);
      const label=document.createElement("span");
      button.append(slot,label);row.append(button);
      button.onclick=()=>selectLayoutSlot(group,index);
      return {button,label};
    });
  }
  function layoutLabel(group:SlotGroup,index:number){
    return group==="trays" ? foods[FRYER_FOOD_IDS.indexOf(cartLayout.trays[index])] :
      sauces[PLAYER_SAUCE_IDS.indexOf(cartLayout.sauces[index])];
  }
  function renderLayoutSlots(){
    for(const group of ["trays","sauces"] as const)layoutButtons[group].forEach(({button,label},i)=>{
      const name=layoutLabel(group,i);
      label.textContent=name;
      button.setAttribute("aria-label",(group==="trays"?"Food tray ":"Sauce position ")+(i+1)+": "+name);
      button.setAttribute("aria-pressed",String(selectedSlot?.group===group&&selectedSlot.index===i));
    });
  }
  let layoutSavedForExit=true;
  function writeCartLayout(next:StallLayout, message:string){
    if(!layoutDialog.open||!mayArrangeStall(phase))return;
    selectedSlot=null;cartLayout=next;applyCartLayout();renderLayoutSlots();
    try {
      localStorage.setItem(STALL_LAYOUT_KEY,JSON.stringify(cartLayout));
      layoutSavedForExit=true;layoutNote.textContent=message+" Saved.";
    } catch {
      layoutSavedForExit=false;layoutNote.textContent=message+" This session only.";
    }
  }
  function selectLayoutSlot(group:SlotGroup,index:number){
    if(!layoutDialog.open||!mayArrangeStall(phase))return;
    if(selectedSlot?.group===group){
      const first=selectedSlot.index;
      if(first===index){
        selectedSlot=null;renderLayoutSlots();layoutNote.textContent="Selection cleared.";return;
      }
      const before=layoutLabel(group,first),after=layoutLabel(group,index);
      writeCartLayout(swapStallSlots(cartLayout,group,first,index),"Swapped "+before+" and "+after+".");
      return;
    }
    selectedSlot={group,index};
    renderLayoutSlots();
    layoutNote.textContent=layoutLabel(group,index)+" selected. Pick another position in this group.";
  }
  layoutOpen.onclick=()=>{
    if(!mayArrangeStall(phase)||layoutDialog.open)return;
    selectedSlot=null;renderLayoutSlots();layoutNote.textContent="";
    layoutDialog.showModal();
    layoutButtons.trays[0]?.button.focus({preventScroll:true});
  };
  get("#layout-close").onclick=()=>layoutDialog.close();
  get("#layout-reset").onclick=()=>writeCartLayout(DEFAULT_STALL_LAYOUT,"Default positions restored.");
  layoutDialog.addEventListener("close",()=>{
    selectedSlot=null;
    if(!layoutOpen.hidden)layoutOpen.focus({preventScroll:true});
  });
  const foodGuide=mountFoodGuide(stage,{
    rows:()=>cartLayout.trays.map(id=>{
      const i=FRYER_FOOD_IDS.indexOf(id);
      return {id,name:foods[i],price:prices[i],count:economy&&stockMode!=="hold"?economy.stock.quantities[id]:null};
    }),
    mayOpen:()=>pointer<0&&!stage.querySelector("dialog[open]"),
    pause:()=>{
      if(phase==="intro"||phase==="over"||paused)return false;
      hold();return true;
    },
    resume:owned=>{if(owned&&paused&&!document.hidden&&phase!=="intro"&&phase!=="over")hold();}
  });
  const copy=(heading:string,prompt:string)=>{
    get("h1").textContent=heading;get("#prompt").textContent=prompt;
  };
  function notify(text:string){
    news.hidden=false;news.textContent=text;noticeUntil=time+2.1;
  }
  function intro(){
    copy("Your cart, your shift", "Day "+day+" · "+district()+" · Earn ₱"+shift.quota+" in 60s"+(best?" · Best ₱"+best:""));
    cta.textContent=isRestockIntermission()?"Visit supplier":"Open stall";
    get("#speech b").textContent=queue.line[0].name.toUpperCase()+" · FIRST IN LINE";
    get("#speech strong").textContent=customerLine(queue.line[0].name,day,0,"greet");
  }
  function refreshStockLabels(){
    buttons.forEach((button,i)=>{
      const count=economy&&stockMode!=="hold"?economy.stock.quantities[FRYER_FOOD_IDS[i]]:null;
      countedTrays[i].setCount(count);
      const base=foods[i]+" · ₱"+prices[i];
      button.setAttribute("aria-label",base+(count===null?"":count===0?" · sold out":" · "+count+" left"));
      button.removeAttribute("title");
      button.style.opacity=count===0?".55":"";
      const label=button.querySelector(".ticket-stock");
      if(label)label.textContent=count===null?"₱"+prices[i]:count===0?"SOLD OUT":"₱"+prices[i]+" · "+count;
    });
  }
  function ticket(){
    get("#receipt").textContent=district().toUpperCase()+" · DAY "+day;
    get("#earnings").textContent="₱"+shift.sales+" / "+shift.quota;
    get("#left").textContent=Math.ceil(shift.left)+"s";
    get("#served").textContent=shift.served+" served · "+shift.lost+" left";
  }
  function availableFood(choice:number){
    if(!economy || economy.stock.quantities[FRYER_FOOD_IDS[choice]]!==0)return choice;
    const available=FRYER_FOOD_IDS.findIndex(id=>economy!.stock.quantities[id]>0);
    return available<0?choice:available;
  }
  function chooseMeal(serial:number,guest:MealOrder["guest"]):MealOrder{
    const requested=serial===0?day%foods.length:serial===1?FRIES_FOOD_INDEX:(food+1+Math.floor(Math.random()*(foods.length-1)))%foods.length;
    return {serial,guest,food:availableFood(requested),flavor:friesFlavorForOrder(day,serial),
      sauce:serial===0?(day+Math.floor(day/3))%sauces.length:Math.floor(Math.random()*sauces.length)};
  }
  function orderText(order:MealOrder){
    const canonical=needsFriesPowder(order.food)?"Fries · "+FRIES_FLAVOR_LABELS[order.flavor]:foods[order.food]+", "+sauces[order.sauce].toLowerCase();
    return customerOrderText(order.guest.name,day,order.serial,canonical);
  }
  function listenForNextMeal(){
    // Sometimes the next named guest calls their order while the current guest
    // is still being served. This ticket cannot load food, reserve stock, or pay.
    if(nextMeal||shift.order%2!==0||time-mainOpenedAt<2.2||!queue.nextArrived())return;
    nextMeal=chooseMeal(shift.order+1,queue.line[1]);
    queuedName.textContent=nextMeal.guest.name+" · Up next";
    queuedFood.textContent=orderText(nextMeal);
    queuedOrder.hidden=false;
  }
  function next(){
    if(phase!=="intro"&&phase!=="over"){queue.advance();shift.advance();}
    const pending=nextMeal?.guest===queue.line[0]&&nextMeal.serial===shift.order?nextMeal:undefined;
    nextMeal=undefined;queuedOrder.hidden=true;mainOpenedAt=time;
    phase="choose"; cta.hidden=true; meter.hidden=true;
    orderPointStartedAt=null;
    const order=pending??chooseMeal(shift.order,queue.line[0]);
    requestedFriesFlavor=order.flavor;
    food=availableFood(order.food);sauce=order.sauce;
    if(pending&&food!==pending.food)notify(foods[pending.food]+" sold out. "+pending.guest.name+" switched to "+foods[food]+".");
    speed=Math.min(1.65,1+.045*shift.served+.03*(day-1));
    sticks.forEach(s=>s.visible=false);
    buttons.forEach(b=>b.classList.remove("picked"));
    speech.hidden=false;
    get("#speech b").textContent=queue.line[0].name.toUpperCase()+" · "+(queue.line.length-1)+" WAITING";
    get("#speech strong").textContent=orderText(order);
    buko.reset(shift.order===0);
    bukoRequest.hidden=buko.state!=="requested";
    bukoRequest.textContent="Buko Pandan din, po! +₱"+BUKO_PANDAN_PRICE;
    ticket();resetBatch();
  }
  function begin(){
    if(layoutDialog.open||!mayArrangeStall(phase))return;
    if(!economy||stockMode==="hold"){notify("Stock unavailable. The current save was kept.");return;}
    if(!condimentLevels.beginShiftSupplies()){notify("Supplies are busy. Try opening the stall again.");return;}
    const nextSerial=economy?economy.lastClosedSerial+1:0;
    runSerial=Number.isSafeInteger(nextSerial)?nextSerial:0;
    layoutOpen.hidden=true;returnMainMenu.hidden=true;if(stockPanel.open)stockPanel.close();emptyDelivery();refreshStockLabels();
    audio.startMusic();audio.play("order");shift=new Shift(day);queue.reset();sideIndex=0;side.hidden=true;restock=0;
    clearSidePresentation();
    pause.hidden=false;news.hidden=true;lockedUntil=0;get("aside").hidden=false;next();last=performance.now();
  }
  function tag(label:string,id:string){
    const el=document.createElement("button");
    el.className="station";el.id=id;el.textContent=label;stage.append(el);return el;
  }
  const saucesUI=sauces.map((s,i)=>tag(s,"dip"+i));
  const pan=tag("Fryer","pan"),pay=tag("","pay"),side=tag("","side");
  get("header nav").prepend(side);
  const bukoButton=tag("Pour Buko","buko-order") as HTMLButtonElement;
  bukoButton.hidden=true;bukoButton.type="button";bukoButton.onclick=beginBukoPour;
  const ketchupButton=tag("Add ketchup", "ketchup-option");
  ketchupButton.type="button";ketchupButton.hidden=true;
  ketchupButton.onclick=addKetchup;
  const powder=document.createElement("div");
  powder.className="station";powder.id="powder";
  const powderChoices=document.createElement("div"),powderGroup=document.createElement("div");
  powderChoices.className="powder-choices";
  powderChoices.setAttribute("role","group");powderChoices.setAttribute("aria-label","Fries powder options");
  const powderTitle=document.createElement("b");
  powderTitle.className="powder-title";powderTitle.textContent="Fries powder";
  const powderButtons=FRIES_FLAVORS.map(flavor=>{
    const button=document.createElement("button");
    button.type="button";button.className="powder-choice";button.dataset.friesFlavor=flavor;
    button.textContent=FRIES_FLAVOR_LABELS[flavor];
    button.setAttribute("aria-label",FRIES_FLAVOR_LABELS[flavor]+" fries powder");
    button.onclick=()=>seasonFries(flavor);
    powderChoices.append(button);return button;
  });
  const powderReady=document.createElement("span");
  powderReady.className="powder-ready";powderReady.hidden=true;
  powderGroup.append(powderTitle,powderChoices);
  powder.append(powderGroup,powderReady);stage.append(powder);
  const friesPrepButton=tag("Skewer fries","fries-prep") as HTMLButtonElement;
  friesPrepButton.type="button";
  friesPrepButton.hidden=powder.hidden=side.hidden=true;hidePayment();
  friesPrepButton.onclick=beginFriesPrep;
  const snacks=[createStick(0),new T.Group()];
  // Caramelized turon with a folded wrapper and streaks of brown sugar.
  const roll=new T.Mesh(new T.CylinderGeometry(.068,.066,.48,8),new T.MeshStandardMaterial({color:0xe79731}));
  roll.rotation.z=1.28;snacks[1].add(roll);
  for(let i=-2;i<=2;i++){
    const band=new T.Mesh(new T.TorusGeometry(.067,.006,4,9),new T.MeshStandardMaterial({color:0x913e10}));
    band.position.y=i*.076;band.rotation.x=1.42+.24*Math.sin(i);roll.add(band);
  }
  const snackBottom=snacks.map(object=>new T.Box3().setFromObject(object,true).min.y);
  const readyPlate=new T.Mesh(new T.BoxGeometry(1.03,.027,.120),
    new T.MeshStandardMaterial({color:0x506566,metalness:.45,roughness:.48}));
  readyPlate.position.set(2.62,1.014,-.633);
  scene.add(...snacks,readyPlate);
  readyPlate.visible=false;snacks.forEach(s=>s.visible=false);
  let snack=snacks[0],sideFood=selfServeSnackAt(0);
  let sideIndex=0,sideTime=0,runner=false,restock=0;
  const sideGuest=queue.publicGuest;
  const gripWorld=new T.Vector3(),propDelta=new T.Vector3();
  let sideActor: typeof queue.line[number] | undefined,sideOpened=0;
  let sideMotion: ReturnType<typeof createSideServeMotion> | undefined;
  let sideDipSerial=0,sideDipApplication: {serial:number;dip:SideServeDip}|undefined;
  function clearSidePresentation() {
    condimentLevels.endServing("customer",sideDipSerial);
    readyPlate.visible=false;snacks.forEach(s=>s.visible=false);
    sideActor=undefined;sideMotion=undefined;sideDipApplication=undefined;side.disabled=false;
  }
  function sidePresentation() {
    return sideMotion?.sample(time-sideOpened);
  }
  function applySideDipAtContact(){
    const application=sideDipApplication;
    if(!application)return;
    sideDipApplication=undefined;
    if(condimentLevels.tryApply("customer",application.serial,customerCondiment(application.dip.id))==="applied"){
      cartLiquids.hit("sauce",application.dip.point,time,application.dip.id==="suka"?0xf4e1b4:0xc9874b,.105);
    }
  }
  function paintSideGuest(frame:ReturnType<typeof sidePresentation>) {
    if(!frame || !sideActor || sideActor!==sideGuest() || sideActor.exit || side.hidden) {
      readyPlate.visible=false;snacks.forEach(s=>s.visible=false);return;
    }
    const placedGrip=sideActor.setSelfServeGrip(frame.gripWorld,frame.reachWeight);
    readyPlate.visible=!frame.carrying;
    snacks.forEach(s=>s.visible=s===snack&&(!frame.carrying||placedGrip));
    snack.scale.setScalar(frame.foodScale);
    snack.quaternion.copy(frame.foodRotation);
    if(!frame.carrying) {
      snack.position.copy(frame.restFoodWorld);
    } else if(placedGrip) {
      sideActor.readSelfServeGrip(gripWorld);
      const application=sideDipApplication;
      if(application&&hasSideServeDipContact(frame,gripWorld,application.dip.point))applySideDipAtContact();
      propDelta.copy(frame.localGrip).multiplyScalar(frame.foodScale).applyQuaternion(snack.quaternion);
      snack.position.copy(gripWorld).sub(propDelta);
    }
  }
  function sideOrder(dt:number){
    if(side.hidden){
      const guest=sideGuest();
      if(shift.elapsed<[5,18,32,45][sideIndex] || sideIndex>=4 || !queue.sideArrived())return;
      // Side service is intentionally restricted to ready snacks, never a batch of fries.
      sideFood=selfServeSnackAt(sideIndex);
      if(!takeStock(SELF_SERVE_FOOD_IDS[sideFood==="Turon"?1:0])){sideIndex++;return;}
      snack=sideFood==="Turon"?snacks[1]:snacks[0];
      sideActor=guest;sideOpened=time;
      const dip=chooseSideServeDip(condiments,sideFood,day,sideIndex,
        id=>condimentLevels.hasFill(customerCondiment(id)));
      const liquid=dip?.point??null;
      if(dip){
        const serial=++sideDipSerial;
        condimentLevels.beginServing("customer",serial);
        sideDipApplication={serial,dip};
      }
      sideMotion=createSideServeMotion(sideFood,guest.root.position,guest.root.rotation.y,guest.root.scale.x,liquid,reduced,
        snackBottom[sideFood==="Turon"?1:0]);
      side.hidden=false;sideTime=7;runner=(sideIndex++ + day)%2===0;
      side.classList.remove("runner");audio.play("order");
    }
    if(!sideActor||sideActor!==sideGuest()||sideActor.exit){side.hidden=true;clearSidePresentation();return;}
    sideTime-=dt;
    const ready=sidePresentation()?.ready===true;
    // Reduced motion consumes at the same logical ready beat, once, without the animated contact.
    if(reduced&&ready)applySideDipAtContact();
    side.disabled=!ready;
    const leaving=ready&&runner&&sideTime<4;
    side.classList.toggle("runner",leaving);
    side.textContent=sideGuest().name+" · "+(ready?(leaving?"Hoy! Bayad po!":runner?customerSelfServeLine(sideGuest().name,sideFood):sideFood+" · Take ₱10")+" ("+Math.ceil(sideTime)+")":sideFood);
    if(sideTime<=0){
      notify(runner?"Takbo! Unpaid "+sideFood:"Missed the payment");
      shift.lost++;shift.streak=0;queue.advanceSide();side.hidden=true;clearSidePresentation();ticket();
    }
  }
  side.onclick=()=>{
    if(paused||side.hidden||side.disabled||sideActor!==sideGuest())return;
    if(runner&&sideTime>=4){notify("Watch for the money…");return;}
    if(runner){runner=false;sideTime=4;audio.play("ding");notify("Ay, oo nga pala!");sideOrder(0);return;}
    shift.sales+=10;shift.served++;ticket();side.hidden=true;clearSidePresentation();
    audio.play("market-paid");notify("Self-serve · +₱10");queue.advanceSide();
  };
  function frontPayer(){
    const payer=mainPayment;
    return phase==="serve"&&payer?.serial===shift.order&&payer.guest===queue.line[0]&&queue.frontArrived()?payer:undefined;
  }
  function collect(){
    if(paused||!frontPayer())return;
    const bukoPrice=buko.takePayment();
    if(bukoPrice===null)return;
    mainPayment=undefined;
    const amount=shift.sell(prices[food]+bukoPrice,cooked);
    audio.play("market-paid");notify(customerLine(queue.line[0].name,day,shift.order,"thanks")+" +₱"+amount);
    next();
  }
  pay.onclick=collect;
  function hidePayment(){
    pay.hidden=pay.disabled=true;pay.textContent="";pay.removeAttribute("aria-label");
  }
  function updatePayLabel(){
    if(!frontPayer()||!buko.readyToPay()){hidePayment();return;}
    const addon=buko.state==="delivered"?BUKO_PANDAN_PRICE:0;
    const total=prices[food]+(cooked?10:0)+(cooked&&shift.streak>=2?5:0)+addon;
    pay.hidden=pay.disabled=false;pay.textContent="Take ₱"+total;
    pay.setAttribute("aria-label","Collect ₱"+total+(addon?", including Buko Pandan":""));
  }
  function beginBukoPour(){
    if(paused||!frontPayer()||pointer>=0)return;
    if(buko.beginPour(reduced))audio.play("clean");
  }
  let pointer=-1,dx=0,dy=0,grabX=0,grabY=0,holdingBuko=false;
  const bukoDrag=new T.Vector3();
  function presentBuko(dt:number){
    const serving=phase==="serve";
    if(holdingBuko){
      bukoDrag.set(2*dx/stage.clientWidth-1,1-2*dy/stage.clientHeight,.5).unproject(camera);
      bukoDrag.sub(camera.position).normalize().multiplyScalar(3.3).add(camera.position);
      bukoDrag.y-=.07;
    }
    buko.update(dt,serving,holdingBuko?bukoDrag:null);
    const state=buko.state;
    bukoButton.hidden=!serving||(state!=="requested"&&state!=="pouring"&&state!=="ready");
    if(bukoButton.hidden)return;
    const text=state==="ready"?"Drag Buko":state==="pouring"?"Pouring…":"Pour Buko";
    if(bukoButton.textContent!==text)bukoButton.textContent=text;
    if(bukoButton.dataset.bukoStage!==state)bukoButton.dataset.bukoStage=state;
    bukoButton.disabled=state==="pouring";
    bukoButton.tabIndex=state==="ready"?-1:0;
    bukoButton.setAttribute("aria-label",state==="ready"?"Buko Pandan ready. Drag to the front guest.":state==="pouring"?"Pouring Buko Pandan":"Pour the ordered Buko Pandan");
  }
  function cancel(){
    pointer=-1;holdingBuko=false;sticks.forEach(s=>s.scale.setScalar(1));
    stage.classList.remove("dragging");
  }
  function friesInStock(){
    return !!economy&&stockMode!=="hold"&&economy.stock.quantities[FRYER_FOOD_IDS[FRIES_FOOD_INDEX]]>0;
  }
  function describeFriesPrep(){
    if(friesSkewer.state==="ready") copy("Drag the skewered fries to the fry basket","Lift when golden, then add "+wantsFriesFlavor()+" powder.");
    else if(friesSkewer.state==="threading") copy("Skewering fries","Get ready to drag them from your holder.");
    else copy("Skewer fries at your prep holder","Tap Skewer fries, then cook them for the "+wantsFriesFlavor()+" order.");
  }
  function beginFriesPrep(){
    if(paused||phase!=="choose"||!needsFriesPowder(food)||time<restock)return;
    if(!friesInStock()){notify("Sold out: Fries");return;}
    if(friesSkewer.beginPrep(reduced)) describeFriesPrep();
  }
  function resetBatch(){
    cancel();phase="choose";mainPayment=undefined;hidePayment();meter.hidden=true;
    // A replacement cooked batch, including after a burn, receives a fresh condiment token.
    condimentLevels.beginServing("player",++playerCondimentSerial);
    condimentRefill.setAvailable(!paused);
    setKikiamLook(sticks[KIKIAM_INDEX],"ready");
    friesSkewer.reset();ketchup.reset();
    sticks.forEach(s=>s.visible=false);
    buttons.forEach((b,i)=>b.classList.toggle("picked",i===food));
    pan.textContent=food===2?"Grill":food===3?"Fry basket":"Fryer";
    if(needsFriesPowder(food))describeFriesPrep();
    else copy("Drag "+foods[food]+" to the "+pan.textContent.toLowerCase(),"Lift when golden, then drag to "+sauces[sauce]+".");
  }
  function action(){
    if(!paused&&(phase==="intro"||phase==="over")){if(isRestockIntermission())supplierOpen();else begin();}
  }
  function respond(){
    if(paused||!shift.incident||danger.hidden)return;
    if(shift.incident==="thief")lockedUntil=time+3;
    notify(shift.resolve(true)!);danger.hidden=true;audio.play("ding");
  }
  danger.onclick=respond;
  function hold(){
    if(phase==="intro"||phase==="over")return;
    cancel();
    paused=!paused;pause.textContent=paused?"Resume":"Pause";
    condimentRefill.setAvailable(!paused);
    if(paused)audio.stopMusic();else {last=performance.now();audio.startMusic();}
    stage.classList.toggle("paused",paused);
  }
  pause.onclick=hold;
  cta.onclick=action;
  const returnMainMenu=get("#return-main-menu") as HTMLButtonElement;
  returnMainMenu.hidden=!options.onReturnToMenu;
  let leavingForMenu=false;
  returnMainMenu.onclick=()=>{
    if(!options.onReturnToMenu||leavingForMenu||returnMainMenu.hidden||
      !mayArrangeStall(phase)||layoutDialog.open)return;
    if(!mayReturnToRushMenu({phase,layoutOpen:layoutDialog.open,layoutSaved:layoutSavedForExit,
      durable:stockMode==="durable",rawStock,day,best},()=>{
        return {stock:localStorage.getItem(stockKey),day:localStorage.getItem(dayKey),
          best:localStorage.getItem(storeKey)};
      })){
      notify("Stay here for now. Progress or cart changes are not confirmed saved.");
      return;
    }
    leavingForMenu=true;returnMainMenu.disabled=true;
    options.onReturnToMenu();
  };
  const mute=get("#mute");
  const showSound=()=>{
    mute.textContent=audio.isMuted?"Muted":"Sound on";
    mute.setAttribute("aria-pressed",String(!audio.isMuted));
  };
  showSound();
  mute.onclick=()=>{
    audio.toggleMuted();showSound();
    options.onSoundChanged?.(!audio.isMuted);
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden && !paused)hold();});
  window.addEventListener("keydown",e=>{
    if(e.repeat||layoutDialog.open)return;
    const formField=e.target instanceof HTMLElement&&e.target.closest("input,select,textarea,[contenteditable]");
    if(e.code==="KeyL"&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!formField){
      e.preventDefault();foodGuide.toggle();return;
    }
    if(foodGuide.open)return;
    if(e.key==="Escape")hold();
    if(e.code==="Space"&&!(e.target instanceof HTMLElement&&e.target.closest("button,a,input,select,textarea,[contenteditable]"))){
      e.preventDefault();action();
    }
    if(e.code==="KeyF")respond();
  });
  const project=(x:number,y:number,z:number)=>{
    const p=new T.Vector3(x,y,z).project(camera);
    return [(p.x+1)*stage.clientWidth/2,(1-p.y)*stage.clientHeight/2];
  };
  function position(el:HTMLElement,x:number,y:number,z:number){
    const [a,b]=project(x,y,z);el.style.left=a+"px";el.style.top=b+"px";
  }
  function near(x:number,y:number,z:number,w:number,h:number){
    const [a,b]=project(x,y,z), scale=project(1,y,z)[0]-stage.clientWidth/2;
    return Math.abs(dx-a)<Math.max(20,w*scale)&&Math.abs(dy-b)<Math.max(24,h*scale);
  }
  const atPan=()=>near(0,1.35,1.39,.71,.4);
  const atFriesPrep=()=>near(FRIES_PREP.pick.x,FRIES_PREP.pick.y,FRIES_PREP.pick.z,FRIES_PREP.hitHalfW,FRIES_PREP.hitHalfH);
  const atBowl=(i:number)=>{
    const {x,z}=sauceBowls[i].position;
    return near(x,1.19,z,.29,.38);
  };
  const atPowder=()=>near(FRIES_POWDER_ANCHOR.x,FRIES_POWDER_ANCHOR.y,FRIES_POWDER_ANCHOR.z,.31,.27);
  function renderPowderOptions(){
    const choosing=needsFriesPowder(food)&&phase==="season";
    const ready=needsFriesPowder(food)&&phase==="plate";
    ketchupButton.hidden=!ready;
    const ketchupLabel=ketchup.applied?"Ketchup added":"Add ketchup";
    if(ketchupButton.textContent!==ketchupLabel)ketchupButton.textContent=ketchupLabel;
    const disabled=String(ketchup.applied||paused||pointer>=0);
    if(ketchupButton.getAttribute("aria-disabled")!==disabled)ketchupButton.setAttribute("aria-disabled",disabled);
    powder.hidden=!choosing&&!ready;
    powderGroup.hidden=!choosing;
    powderReady.hidden=!ready;
    const mode=choosing?"choose":"ready";
    if(powder.dataset.mode!==mode)powder.dataset.mode=mode;
    if(ready){
      const label=wantsFriesFlavor()+" fries";
      if(powderReady.textContent!==label)powderReady.textContent=label;
    }
  }
  function addKetchup(){
    if(paused||pointer>=0||phase!=="plate"||!needsFriesPowder(food)||ketchup.applied)return;
    if(!consumePlayerCondiment("player:ketchup"))return;
    if(!ketchup.apply())return;
    renderPowderOptions();audio.play("clean");notify("Ketchup added.");
  }
  function powderAtDrop(e:PointerEvent):FriesFlavor|undefined {
    if(powder.hidden||powderGroup.hidden)return;
    const match=powderButtons.findIndex(button=>{
      const r=button.getBoundingClientRect();
      return r.width>0&&r.height>0&&e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
    });
    return match<0?undefined:FRIES_FLAVORS[match];
  }
  function seasonFries(flavor:FriesFlavor){
    if(paused||pointer>=0||phase!=="season"||!needsFriesPowder(food))return;
    if(!acceptsFriesFlavor(requestedFriesFlavor,flavor)){
      audio.play("market-retry");
      notify("Not "+FRIES_FLAVOR_LABELS[flavor]+". "+wantsFriesFlavor()+" powder ang order.");
      return;
    }
    if(!consumePlayerCondiment(playerPowderId(flavor)))return;
    pan.textContent="Ready";phase="plate";audio.play("clean");servedAt=time;
    renderPowderOptions();
    const detail:FriesPowderAppliedDetail & {flavor:FriesFlavor}={anchor:FRIES_POWDER_ANCHOR,golden:cooked,flavor};
    stage.dispatchEvent(new CustomEvent(FRIES_POWDER_APPLIED_EVENT,{bubbles:true,detail}));
    copy("Drag the "+wantsFriesFlavor()+" fries to "+queue.line[0].name,"Hand them over, then collect the payment.");
  }
  const guest=()=>queue.frontArrived()&&near(MAIN_COUNTER.x,1.88,MAIN_COUNTER.z,.59,.72);
  const atBukoPickup=()=>near(BUKO_PICKUP.x,BUKO_PICKUP.y+.075,BUKO_PICKUP.z,.31,.25);
  function trySidePayment(){
    if(side.hidden||side.disabled||!near(PUBLIC_COUNTER.x,1.86,PUBLIC_COUNTER.z,.45,.59))return false;
    side.click();return true;
  }
  function move(e:PointerEvent){
    const rect=stage.getBoundingClientRect();dx=e.clientX-rect.left;dy=e.clientY-rect.top;
  }
  stage.addEventListener("pointerdown",e=>{
    if(refillDrawerOpen||paused||pointer>=0||e.button!==0||phase==="intro"||phase==="over")return;
    const el=e.target as HTMLElement;
    if(el.closest("button:not(.ticket):not(.station),#pay,#side,#ketchup-option,#refill-drawer,.refill-target"))return;
    move(e);
    const bukoPickup=!!frontPayer()&&
      (bukoButton.contains(el)||(!el.closest("button")&&atBukoPickup()));
    if(bukoPickup&&buko.state==="ready"){
      grabX=dx;grabY=dy;pointer=e.pointerId;holdingBuko=true;stage.setPointerCapture(pointer);
      stage.classList.add("dragging");return;
    }
    if(bukoPickup&&buko.state==="requested"){beginBukoPour();return;}
    if(bukoButton.contains(el))return;
    const prepPickup=phase==="choose"&&needsFriesPowder(food)&&
      (friesPrepButton.contains(el)||(!el.closest(".ticket")&&atFriesPrep()));
    if(prepPickup&&friesSkewer.state!=="ready"){beginFriesPrep();return;}
    if(!prepPickup&&(shift.incident==="thief"||shift.incident==="snatch")&&
      (near(bench.thief.root.position.x,1.9,-1.14,.51,.57)||near(-1.68,1.22,1.33,.63,.32))){respond();return;}
    if(phase!=="choose"&&trySidePayment())return;
    if(phase==="serve"&&guest()){collect();return;}
    if(prepPickup){
      if(!friesInStock()){notify("Sold out: Fries");return;}
      if(time<restock)return;
    }else if(phase==="choose"){
      const ticket=buttons.findIndex(b=>b.contains(el));
      let i=ticket, nearest=Infinity;
      if(i<0) trays.forEach((tray,j)=>{
        const {x,z}=tray.position;
        if(!near(x,1.26,z,.55,.42))return;
        const [cx,cy]=project(x,1.26,z);
        const distance=(dx-cx)**2+(dy-cy)**2;
        if(distance<nearest){i=j;nearest=distance;}
      });
      // When a projected customer tap overlaps a tray, the tray or its ticket wins.
      if(i<0){trySidePayment();return;}
      if(i!==food){notify("Pabili ng "+foods[food]+" po!");return;}
      if(needsFriesPowder(food)){notify(friesSkewer.state==="ready"?"Pick up the skewered fries at your prep holder.":"Skewer fries at your prep holder first.");return;}
      if(time<restock)return;
    }else if(phase==="cook"){
      if(!atPan())return;
      if((time-cookStart)*speed<1){notify("Hilaw pa! Wait for gold.");return;}
      cooked=(time-cookStart)*speed<=2.7;
      if(food===KIKIAM_INDEX)setKikiamLook(sticks[KIKIAM_INDEX],"golden");
      meter.hidden=true;
      if(needsFriesPowder(food)){
        phase="season";renderPowderOptions();
        copy("Season the fries","Drop on "+wantsFriesFlavor()+" powder, as ordered.");
      }else{
        phase="dip";copy("Dip in "+sauces[sauce],"Release over the matching bowl.");
      }
    }else if(phase==="dip"||phase==="season"){
      if(!atPan())return;
    }else if(phase==="plate"){
      if(needsFriesPowder(food)?!(powderReady.contains(el)||atPowder()):!atBowl(sauce))return;
    }else return;
    grabX=dx;grabY=dy;pointer=e.pointerId;stage.setPointerCapture(pointer);
    stage.classList.add("dragging");
  });
  stage.onpointermove=e=>{if(pointer===e.pointerId)move(e);};
  stage.onpointercancel=e=>{if(pointer===e.pointerId)cancel();};
  stage.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    const droppedBuko=holdingBuko;
    move(e);cancel();
    if(Math.hypot(dx-grabX,dy-grabY)<8)return;
    if(droppedBuko){
      if(!paused&&frontPayer()&&guest()&&buko.handOver()){
        get("#speech strong").textContent="Bayad po!";updatePayLabel();audio.play("ding");
        copy("Collect payment","Buko Pandan is included in the total.");
      }else notify("Give the Buko Pandan to the front customer.");
      return;
    }
    if(phase==="choose"&&atPan()){
      if(needsFriesPowder(food)&&friesSkewer.state!=="ready")return;
      // Isaw uses the grill even though it shares the drag target with the fryer.
      if(food===2){
        if(!acceptLoadFood(food))return;
      }else{
        const started=condimentLevels.tryStartFryer(()=>acceptLoadFood(food));
        if(started!=="applied"){
          if(started==="empty")notify("Fryer oil is empty. Bring an oil bottle from the refill drawer to the fryer.");
          else if(started==="invalid")notify("Could not start the fryer. Try that batch again.");
          return;
        }
      }
      phase="cook";cookStart=time;goldenCuePlayed=false;meter.hidden=false;audio.play("sizzle");
      if(food!==2)cartLiquids.hit("oil",new T.Vector3(0,1.355,1.39),time,0xffd395);
      get("#zone").style.cssText="left:20%;width:34%";
      const topping=needsFriesPowder(food)?wantsFriesFlavor()+" powder":sauces[sauce];
      copy(food===2?"Watch the grill":"Watch the oil","Drag to "+topping+" when ready.");
    }else if(phase==="season"&&needsFriesPowder(food)){
      const flavor=powderAtDrop(e);
      if(!flavor){notify("Pick "+wantsFriesFlavor()+" powder for these fries.");return;}
      seasonFries(flavor);
    }else if(phase==="dip"&&!needsFriesPowder(food)){
      const nearest=sauceBowls.map(({position:{x,z}})=>{
        const [px,py]=project(x,1.19,z);
        return (dx-px)**2+(dy-py)**2;
      });
      if(!atBowl(sauce)||nearest[sauce]!==Math.min(...nearest)){notify("Sa "+sauces[sauce]+" po!");return;}
      if(!consumePlayerCondiment(PLAYER_BOWL_IDS[sauce]))return;
      cartLiquids.hit("sauce",sauceBowls[sauce].position.clone().setY(1.205),time,sauce===0?0xf4e1b4:0xca8a4c);
      pan.textContent="Ready";phase="plate";audio.play("clean");servedAt=time;
      copy("Drag from "+sauces[sauce]+" to "+queue.line[0].name,"Hand over the food across the counter.");
    }else if(phase==="plate"&&guest()){
      mainPayment={serial:shift.order,guest:queue.line[0]};
      phase="serve";servedAt=time;audio.play("ding");
      updatePayLabel();
      bukoRequest.hidden=true;
      if(!buko.readyToPay()){
        get("#speech strong").textContent="Buko Pandan pa, po!";
        copy("Serve the Buko Pandan","Pour it, then hand it to the customer before taking payment.");
      }else{
        get("#speech strong").textContent="Bayad po!";
        copy("Collect payment","Tap the money before they leave.");
      }
    }
  };
  function refillTargets():RefillTarget[]{
    const point=(p:T.Vector3)=>{const [x,y]=project(p.x,p.y,p.z);return {x,y};};
    const find=(name:string,fallback?:T.Vector3)=>()=>{
      const object=scene.getObjectByName(name);
      return object?point(object.getWorldPosition(new T.Vector3())):fallback?point(fallback):null;
    };
    const bound=(id:CondimentId,get:RefillTarget["point"]):RefillTarget=>({id,label:CONDIMENT_LABELS[id],point:get,level:()=>condimentLevels.level(id),blocked:()=>{
      const level=condimentLevels.level(id);
      return level===1?"Already full.":level>0?"Use what’s left first.":null;
    }});
    return [
      ...PLAYER_BOWL_IDS.map((id,i)=>bound(id,()=>point(sauceBowls[i].position.clone().setY(1.198)))),
      bound("player:barbecue",find("refill-barbecue-canister",new T.Vector3(-1.18,1.27,2.15))),
      bound("player:sour-cream",find("refill-sour-cream-canister",new T.Vector3(-.89,1.27,2.15))),
      bound("player:fryer-oil",find("refill-fryer-oil",new T.Vector3(0,1.345,1.39))),
      bound("player:ketchup",find("player-ketchup")),
      bound("customer:suka",find("suka-liquid")),
      bound("customer:matamis",find("matamis-liquid"))
    ];
  }
  function updateRefillView(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    camera.aspect=w/h;
    if(refillDrawerOpen&&!refillCarryId){
      const {eye,lookAt,horizontalHalf,minFov}=REFILL_DRAWER_FOCUS;
      camera.position.set(eye.x,eye.y,eye.z);camera.lookAt(lookAt.x,lookAt.y,lookAt.z);
      const distance=Math.hypot(eye.x-lookAt.x,eye.y-lookAt.y,eye.z-lookAt.z);
      camera.fov=Math.max(minFov,2*Math.atan(horizontalHalf/(distance*camera.aspect))*180/Math.PI);
    }else{
      camera.position.set(0,3.74,5.48);camera.lookAt(0,1.28,0);camera.fov=Math.max(37,2*Math.atan(.68/camera.aspect)*180/Math.PI);
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    updateRefillProjection();
    if(refillDrawerOpen&&!refillCarryId)stage.classList.add("refill-inspection");
    else stage.classList.remove("refill-inspection");
    position(pan,0,1.17,1.69);position(pay,0,1.55,-.85);
    position(powder,FRIES_POWDER_ANCHOR.x,FRIES_POWDER_ANCHOR.y,FRIES_POWDER_ANCHOR.z);
    position(friesPrepButton,FRIES_PREP.label.x,FRIES_PREP.label.y,FRIES_PREP.label.z);
    position(bukoButton,BUKO_LABEL.x,BUKO_LABEL.y,BUKO_LABEL.z);
    const bottleAnchor=condiments.getObjectByName("player-ketchup");
    const bottlePoint=bottleAnchor?.getWorldPosition(new T.Vector3())??new T.Vector3(3.16,1.75,1.246);
    const [kx,ky]=project(bottlePoint.x,bottlePoint.y,bottlePoint.z);
    ketchupButton.style.left=T.MathUtils.clamp(kx,56,w-56)+"px";
    ketchupButton.style.top=T.MathUtils.clamp(ky+21,70,h-105)+"px";
    positionLayoutTargets();
  }
  function updateRefillCarry(id:string|null,point:{x:number;y:number}|null){
    if(refillCarryId!==id){
      refillCarry?.removeFromParent();refillCarry=null;refillCarryId=id;
      if(id){
        const source=playerRefillDrawer.packAnchor(id as RefillDrawerPackId);
        if(source){refillCarry=source.clone(true);refillCarry.visible=true;scene.add(refillCarry);}
      }
      playerRefillDrawer.setOpen(refillDrawerOpen&&!id);
      refreshRefillDrawerPacks();updateRefillView();
    }
    if(!refillCarry||!id)return;
    const source=playerRefillDrawer.packAnchor(id as RefillDrawerPackId);
    if(!source)return;
    source.getWorldQuaternion(refillCarry.quaternion);
    if(!point){source.getWorldPosition(refillCarry.position);refillCarry.position.y+=.23;refillCarry.position.z+=.08;refillCarry.scale.setScalar(1.14);return;}
    const w=stage.clientWidth,h=stage.clientHeight;
    refillCarry.position.set(2*point.x/w-1,1-2*Math.max(10,point.y-(w<=680?31:39))/h,.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(2.50).add(camera.position);
    refillCarry.scale.setScalar(w<=680?1.65:1.15);
  }
  function updateRefillProjection(){
    const handle=playerRefillDrawer.handle;
    if(handle){
      const p=handle.getWorldPosition(new T.Vector3()),[x,y]=project(p.x,p.y,p.z);
      condimentRefill.setHandle(x,y);
    }
    condimentRefill.updateTargets();
  }
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,(low?880:2100)/w));
    renderer.setSize(w,h,false);
    updateRefillView();
  }
  function positionLayoutTargets(){
    saucesUI.forEach((b,i)=>{
      const {x,z}=sauceBowls[i].position;
      position(b,x,1.06,z+.22);
    });
    // Compact tags follow the actual tray's outward edge and keep the same drag target/identity.
    const labelY=-.018,labelFront=.535;
    const pitch=project(lanes[1],1.01+labelY,trayDepth+labelFront)[0]-project(lanes[0],1.01+labelY,trayDepth+labelFront)[0];
    stage.style.setProperty("--ticket-pitch",pitch+"px");
    buttons.forEach((el,i)=>{
      const {x,y,z}=trays[i].position;
      position(el,x,y+labelY,z+labelFront);
    });
  }
  function applyCartLayout(){
    cartLayout.trays.forEach((id,slot)=>{trays[FRYER_FOOD_IDS.indexOf(id)].position.x=lanes[slot];});
    cartLayout.sauces.forEach((id,slot)=>{
      const {x,z}=PLAYER_DIP_SLOTS[slot];
      sauceBowls[PLAYER_SAUCE_IDS.indexOf(id)].position.set(x,0,z);
    });
    // Physical order is also focus order; identity and stock labels remain unchanged.
    get("#prices").append(...cartLayout.trays.map(id=>buttons[FRYER_FOOD_IDS.indexOf(id)]));
    positionLayoutTargets();
  }
  for(const anchor of [pan,...saucesUI,...buttons])anchor.dataset.objectAnchor="";
  for(const [i,button] of saucesUI.entries())button.setAttribute("aria-label",sauces[i]);
  pan.setAttribute("aria-label","Fryer");
  const objectLabels=mountObjectLabels(stage,{
    blocked:()=>paused||refillDrawerOpen||layoutDialog.open||foodGuide.open||stockPanel.open,
    read:()=>{
      const projected=(element:HTMLElement,text:string,x:number,y:number,z:number,w:number,h:number)=>{
        const [sx,sy]=project(x,y,z),scale=project(1,y,z)[0]-stage.clientWidth/2;
        return {element,text,x:sx,y:sy,halfW:Math.max(20,w*scale),halfH:Math.max(24,h*scale)};
      };
      return [
        projected(pan,"Fryer",0,1.35,1.39,.71,.4),
        ...saucesUI.map((button,i)=>{
          const {x,z}=sauceBowls[i].position;
          return projected(button,sauces[i],x,1.19,z,.29,.38);
        }),
        ...buttons.map((button,i)=>{
          const {x,y,z}=trays[i].position;
          const rect=button.getBoundingClientRect(),host=stage.getBoundingClientRect();
          const target=projected(button,button.getAttribute("aria-label")||foods[i],x,y+.02,z+.28,.48,.31);
          if(rect.width&&rect.height){
            const bx=rect.left+rect.width/2-host.left,by=rect.top+rect.height/2-host.top;
            target.halfW=Math.max(target.halfW,Math.abs(bx-target.x)+rect.width/2);
            target.halfH=Math.max(target.halfH,Math.abs(by-target.y)+rect.height/2);
          }
          return target;
        })
      ];
    }
  });
  (import.meta as ImportMeta & {hot?: {dispose(callback:()=>void):void}}).hot?.dispose(()=>objectLabels.destroy());
  window.addEventListener("resize",resize);
  resize();applyCartLayout();intro();refreshStockLabels();renderStockPanel();
  if(isRestockIntermission())supplierOpen();
  function placeStick(sideFrame:ReturnType<typeof sidePresentation>){
    const stick=sticks[food],p=stick.position;
    const dragging=pointer>=0&&!holdingBuko;
    const active=phase!=="over"&&phase!=="intro";
    const friesPrep=active&&needsFriesPowder(food);
    const usePrepHolder=friesPrep&&phase==="choose";
    const stockedPrepHolder=usePrepHolder&&friesInStock();
    friesPrepButton.hidden=!usePrepHolder;
    if(usePrepHolder){
      const mode=friesSkewer.state;
      const label=!stockedPrepHolder?"Fries sold out":mode==="ready"?"Drag to fryer":mode==="threading"?"Skewering…":"Skewer fries";
      if(friesPrepButton.textContent!==label)friesPrepButton.textContent=label;
      if(friesPrepButton.dataset.prepStage!==mode)friesPrepButton.dataset.prepStage=mode;
      friesPrepButton.disabled=!stockedPrepHolder||mode==="threading";
    }
    renderPowderOptions();
    saucesUI.forEach(b=>b.hidden=friesPrep);
    fryer.visible=friesPrep;
    const front=queue.line[0],publicGuest=sideGuest();
    queue.actors.forEach(a=>a.setMood(a===front&&active&&phase!=="serve"
      ?T.MathUtils.clamp(1.6-2*shift.patience/shift.limit,0,1):0,
      a===front?phase==="serve"&&buko.readyToPay():a===publicGuest&&!side.hidden&&!runner&&sideFrame?.ready===true));
    if(phase==="choose"&&queue.frontArrived()){
      orderPointStartedAt??=time;
      front.setOrderPoint(trays[food].position,time-orderPointStartedAt,reduced);
    }
    paintSideGuest(sideFrame);
    bench.tongs.visible=false;
    stick.visible=active&&(dragging||phase!=="choose"||stockedPrepHolder);
    stick.rotation.set(0,food===3?0:1.57,0);
    if(dragging){
      p.set(2*dx/stage.clientWidth-1,1-2*dy/stage.clientHeight,.5).unproject(camera);
      p.sub(camera.position).normalize();
      if(usePrepHolder&&p.y<-.03){
        // Lift a real portion over the worktop, starting from the same holder pose.
        const follow=T.MathUtils.smoothstep(Math.hypot(dx-grabX,dy-grabY),0,38);
        const {x,y,z}=FRIES_PREP.portion;
        p.multiplyScalar((y+.22*follow-camera.position.y)/p.y).add(camera.position);
        p.x=T.MathUtils.lerp(x,T.MathUtils.clamp(p.x,-3.2,3.2),follow);
        p.y=y+.22*follow;
        p.z=T.MathUtils.lerp(z,T.MathUtils.clamp(p.z,.72,2.37),follow);
        stick.quaternion.copy(prepRotation);
        stick.scale.setScalar(FRIES_PREP.portionScale);
      }else{
        p.multiplyScalar(3.2).add(camera.position);
        stick.scale.setScalar(.78);
      }
    }else if(usePrepHolder){
      p.set(FRIES_PREP.portion.x,FRIES_PREP.portion.y,FRIES_PREP.portion.z);
      stick.scale.setScalar(FRIES_PREP.portionScale);
      stick.quaternion.copy(prepRotation);
    }else if(phase==="plate"){
      const age=time-servedAt;
      const lift=reduced?1:T.MathUtils.smoothstep(age,.09,.38);
      const y=needsFriesPowder(food)?1.40:1.198+.15*lift;
      if(needsFriesPowder(food))p.set(FRIES_POWDER_ANCHOR.x,y,FRIES_POWDER_ANCHOR.z);
      else {
        const {x,z}=sauceBowls[sauce].position;
        p.set(x,y,z);
      }
      stick.rotation.set(needsFriesPowder(food)?0:-1.18,0,.15);
    }else if(phase==="serve"){
      // A completed handoff moves the skewer into the customer's reach, then removes it.
      // It never delays payment, including the Buko order path.
      const age=time-servedAt;
      const transfer=reduced?1:T.MathUtils.smoothstep(age,0,.34);
      const guest=mainPayment?.guest.root.position;
      p.set(T.MathUtils.lerp(.27,(guest?.x??0)+.14,transfer),
        1.55-.12*transfer+Math.sin(transfer*Math.PI)*.065,
        T.MathUtils.lerp(-.58,(guest?.z??-.87)+.23,transfer));
      stick.rotation.z=-.22*transfer;
      if(reduced||age>=.43)stick.visible=false;
    }else {
      const entry=phase==="cook"&&food!==2&&!reduced?1-T.MathUtils.smoothstep(time-cookStart,0,.28):0;
      const simmer=phase==="cook"&&!reduced?.013*Math.sin(time*12):0;
      p.set(0,1.43+.27*entry+simmer,1.39);
    }
  }
  function closeShift(){
    if(phase==="over")return;
    condimentLevels.endServing("player",playerCondimentSerial);
    condimentRefill.setAvailable(false);
    cancel();hidePayment();side.hidden=bukoButton.hidden=true;clearSidePresentation();friesSkewer.reset();buko.reset();ketchup.reset();
    phase="over";pause.hidden=true;meter.hidden=true;cta.hidden=false;layoutOpen.hidden=false;
    returnMainMenu.hidden=!options.onReturnToMenu;
    danger.hidden=true;news.hidden=true;speech.hidden=true;queuedOrder.hidden=true;nextMeal=undefined;mainPayment=undefined;shift.incident=null;
    const passed=shift.sales>=shift.quota;
    if(economy&&stockMode!=="hold"&&runSerial){
      const credit=settleClosedShift(economy,stockSpecs,runSerial,shift.sales);
      if(!credit.ok||!persistStock(credit.state)){
        stockMode="hold";refreshStockLabels();
      }
    }
    renderStockPanel();
    best=Math.max(best,shift.sales);
    if(passed){day++;districtPlacard.setDay(day);}
    try{localStorage.setItem(dayKey,String(day));localStorage.setItem(storeKey,String(best));}catch{/* Session only */}
    cta.textContent="Visit supplier";
    audio.stopMusic();audio.play("ding");
    copy("Kita today · ₱"+shift.sales,shift.served+" served · "+shift.stopped+" saves · "+(passed?"Next stop: ":"Try again in ")+district());
    sticks.forEach(s=>s.visible=false);buttons.forEach(b=>b.classList.remove("picked"));
    get("aside").hidden=true;
  }
  function updateShift(dt:number){
    const previous=shift.incident;
    const miss=shift.tick(dt,phase!=="serve");
    if(!shift.left){closeShift();return;}
    if(miss){notify(miss);audio.play("burn");ticket();}
    if(miss&&previous==="snatch"){
      const candidates=[0,1,2,KIKIAM_INDEX];
      const target=candidates.includes(food)&&economy?.stock.quantities[FRYER_FOOD_IDS[food]] ? food :
        candidates.find(i=>(economy?.stock.quantities[FRYER_FOOD_IDS[i]]??0)>0);
      const stolen=target!==undefined&&takeStock(FRYER_FOOD_IDS[target]);
      restock=time+2;if(phase!=="serve")resetBatch();
      notify(stolen?"Stolen: "+foods[target!]+" −1":"Nothing left in the tray to take.");
    }
    sideOrder(dt);listenForNextMeal();
    if(shift.incident){
      const event=hazards[shift.incident];
      if(danger.hidden){
        news.hidden=true;danger.hidden=false;audio.play("order",1.5);
        get("#danger b").textContent=event.title;
        get("#danger span").textContent=event.action+"  [F]";
      }
      get("#danger i").style.width=100*shift.remaining/shift.duration+"%";
    }else danger.hidden=true;
    get("#left").textContent=Math.ceil(shift.left)+"s";
    const ratio=phase==="serve"?Math.max(0,1-(time-servedAt)/6):shift.patience/shift.limit;
    get("#speech i").style.width=ratio*100+"%";
    get("#speech i").style.background=ratio<.28?"#ec4937":"#158365";
    if(phase!=="serve" && ratio<.32)get("#speech b").textContent=queue.line[0].name.toUpperCase()+" · GUTOM NA AKO!";
    if(!ratio){
      const incompleteDrink=phase==="serve"&&!buko.readyToPay();
      notify(queue.line[0].name+(incompleteDrink?" left without their Buko Pandan.":" left the line."));audio.play("walkout");
      shift.lost++;shift.streak=0;next();
    }
    if(phase==="cook"){
      const t=(time-cookStart)*speed;
      if(!goldenCuePlayed&&t>=1){
        goldenCuePlayed=true;
        if(t<=2.7)audio.play("fryer-ready");
      }
      get("#needle").style.left=Math.min(99,t*20)+"%";
      get("#sauce p").textContent=t<1?"Cooking…":t<=2.7?"Golden! Drag now · +₱10":"Quick, before it burns!";
      pan.textContent=t<1?"Sizzle…":t<=2.7?"Golden!":"Lift now!";
      if(t>=5){resetBatch();audio.play("burn");notify("Sunog! Try a fresh batch.");}
    }
  }
  function animate(now:number){
    const dt=Math.min(.15,Math.max(0,(now-last)*.001));last=now;
    if(!paused){
      time+=dt;
      if(phase!=="intro" && phase!=="over")updateShift(dt);
      if(time>noticeUntil || shift.incident)news.hidden=true;
      const sideFrame=sidePresentation();
      const posedGuest=sideFrame&&sideActor===sideGuest()&&!sideActor.exit&&!side.hidden?sideActor:undefined;
      queue.update(dt,time,phase==="serve",reduced,posedGuest);
      if(posedGuest && sideFrame) {
        posedGuest.root.position.copy(sideFrame.actorWorld);
        posedGuest.root.rotation.y=sideFrame.yaw;
        posedGuest.animate(time+.92,sideFrame.speed,"idle");
      }
      bench.grate.visible=food===2 && (phase==="cook"||phase==="choose");
      bench.update(dt,time,phase==="cook",shift.incident??"",time<lockedUntil);
      if(friesSkewer.update(dt,reduced)&&phase==="choose"&&needsFriesPowder(food))describeFriesPrep();
      placeStick(sideFrame);
      cartLiquids.update(time);
      presentBuko(dt);
      friesPowderVfx.update(dt,phase==="plate"&&needsFriesPowder(food)&&pointer<0);
      if(!reduced){
        steam.forEach((p,i)=>{
          const u=(time*.55+i*.217)%1;
          const {x,z}=trays[i%trays.length].position;
          p.position.set(x+Math.sin(i*12.3)*.45+.08*Math.sin(time*3+i),1.36+u*.7,z+.28);
          p.scale.set(.16+.19*u,.21+.49*u,1);p.material.opacity=.19*Math.sin(u*Math.PI);
        });
        jeep.position.x=((time*1.85+7)%28)-14; for(const wheel of jeepWheels)wheel.rotation.z=-time*1.85/(.413*.9);
      }
    }
    if(!paused)renderer.render(scene,camera);
  }
  renderer.setAnimationLoop(animate);
}
