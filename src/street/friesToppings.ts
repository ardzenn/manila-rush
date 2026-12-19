import * as T from "three";

const DESIGN = [
  {name:"Barbecue",short:"BBQ",x:-1.18,body:0x6e291c,cap:0xad4328,ink:"#fff2ca",paper:"#742818"},
  {name:"Sour Cream",short:"SOUR CREAM",x:-.89,body:0xeee1b6,cap:0x34724d,ink:"#112d22",paper:"#fff2cd"},
] as const;

/** Two separate physical jars behind the dry-seasoning area; input remains with the existing named choices. */
export function createPowderCanisters(){
  const root=new T.Group();
  root.name="Dry fries seasoning canisters";
  const disposables:{dispose():void}[]=[];
  function add(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
    disposables.push(g,m);
    const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);root.add(mesh);return mesh;
  }
  for(const design of DESIGN){
    const {name,short,x,body,cap,ink,paper}=design,z=2.15;
    const m=(color:number)=>new T.MeshStandardMaterial({color,roughness:.63});
    add(new T.CylinderGeometry(.101,.096,.225,16),m(body),x,1.114,z).name=name+" powder canister";
    add(new T.CylinderGeometry(.111,.111,.043,16),m(cap),x,1.245,z);
    add(new T.CylinderGeometry(.104,.104,.017,16),m(0xb4a17c),x,1.226,z);
    const canvas=document.createElement("canvas");canvas.width=256;canvas.height=100;
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle=paper;ctx.fillRect(0,0,256,100);
    ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.strokeRect(5,5,246,90);
    ctx.fillStyle=ink;ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold 36px system-ui";ctx.fillText(short,128,42,220);
    ctx.font="bold 20px system-ui";ctx.fillText("FRIES POWDER",128,74,220);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;disposables.push(map);
    add(new T.PlaneGeometry(.190,.084),new T.MeshBasicMaterial({map}),x,1.115,z+.104);
  }
  return {root,dispose(){root.removeFromParent();disposables.forEach(x=>x.dispose());}};
}

/** An opt-in topping for an already-seasoned single portion, never a new workflow stage. */
export function createFriesKetchup(portion:T.Object3D) {
  const root=new T.Group();
  root.name="Optional ketchup drizzle";
  root.visible=false;
  portion.add(root);
  const points=Array.from({length:15},(_,i)=>{
    const u=i/14;
    return new T.Vector3(-.215+.43*u,.137+.008*Math.sin(u*Math.PI),-.068+.14*u+.027*Math.sin(u*7*Math.PI));
  });
  const geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points),26,.013,6,false);
  const material=new T.MeshStandardMaterial({color:0xbc2018,roughness:.39});
  root.add(new T.Mesh(geometry,material));
  return {
    get applied(){return root.visible;},
    apply(){if(root.visible)return false;root.visible=true;return true;},
    reset(){root.visible=false;},
    dispose(){root.removeFromParent();geometry.dispose();material.dispose();}
  };
}
