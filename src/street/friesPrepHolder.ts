import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// This holder sits on the vendor's left bench; the stock tray stays on the food rail.
const pick = Object.freeze({x:-2.48,y:1.12,z:2.03});
const hitHalfW=.34, hitHalfH=.25;
const portionYaw = Math.atan(.30);
const portionTilt = Math.atan2(.15,Math.hypot(1,.30));
export const FRIES_PREP = Object.freeze({
  base: Object.freeze({x:-2.30,y:1.001,z:1.99}),
  pick,
  label: Object.freeze({x:-2.34,y:1.06,z:1.79}),
  portion: Object.freeze({x:-2.45,y:1.135,z:1.99}),
  hitHalfW,
  hitHalfH,
  portionScale: .80,
  // With Euler order ZYX this flattens the existing diagonal skewer axis at prep.
  portionYaw,
  portionTilt,
  portionRotation: Object.freeze({x:0,y:portionYaw,z:portionTilt,order:"ZYX" as const}),
});
export const FRIES_PREP_STATION = FRIES_PREP;

export function createFriesPrepHolder() {
  const root = new T.Group();
  root.name = "Vendor fries skewer holder";
  const {x,y,z}=FRIES_PREP.base;
  root.position.set(x,y,z);

  const shell = new T.MeshStandardMaterial({color:0x295a56,roughness:.62,metalness:.13});
  const bed = new T.MeshStandardMaterial({color:0x405456,roughness:.69,metalness:.19});
  const rim = new T.MeshStandardMaterial({color:0xbac3af,roughness:.51,metalness:.29});
  const rubber = new T.MeshStandardMaterial({color:0x252d2c,roughness:.93});
  const accent = new T.MeshStandardMaterial({color:0xccad76,roughness:.76});
  const materials=[shell,bed,rim,rubber,accent];
  const meshes: T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[];
  function piece(name:string,w:number,h:number,d:number,rad:number,x:number,y:number,z:number,material:T.MeshStandardMaterial) {
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,rad),material);
    mesh.name=name;
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    root.add(mesh);
    meshes.push(mesh);
  }

  for(const x of [-.31,.31])for(const z of [-.125,.125]){
    piece("Rubber foot",.13,.012,.078,.004,x,.006,z,rubber);
  }
  piece("Green enameled shell",.94,.030,.44,.013,0,.026,0,shell);
  piece("Recessed skewer bed",.870,.014,.366,.005,0,.044,0,bed);
  for(const z of [-.204,.204]){
    piece("Folded steel hem",.923,.033,.028,.007,0,.057,z,rim);
  }
  piece("Stop edge",.034,.033,.382,.008,-.447,.057,0,rim);
  // The divided open end leaves room for bamboo to approach from the fryer side.
  for(const z of [-.135,.135]){
    piece("Open entry corner",.033,.028,.116,.006,.447,.055,z,rim);
  }
  piece("Painted grip",.255,.014,.008,.003,-.16,.031,.216,accent);
  for(const x of [-.327,.007]){
    piece("Grip rivet",.019,.011,.007,.003,x,.032,.216,rim);
  }

  let disposed = false;
  return {
    root,
    dispose() {
      if(disposed)return;
      disposed = true;
      root.removeFromParent();
      for(const mesh of meshes)mesh.geometry.dispose();
      for(const material of materials)material.dispose();
    },
  };
}
