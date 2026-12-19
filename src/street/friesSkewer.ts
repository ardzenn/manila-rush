import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const PALETTE = [0xffc12d,0xffdf6c,0xffa817,0xffca3c,0xf89a10];
const UP = new T.Vector3(0,1,0);
const AXIS = new T.Vector3(-1,.15,-.30).normalize();
const CENTER = new T.Vector3(0,.022,0);
const SPACING = .060;
const END = .55;

function portions() {
  let seed = 972;
  const rand = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  return Array.from({length:3},(_,layer) => Array.from({length:5-layer},(_,i)=>{
    const length = .288 + rand() * .13, thick = .044 + rand() * .018;
    const yaw = (rand() - .5) * 1.1;
    const x = (rand() - .5) * .075;
    const y = -.042 + layer * .047 + rand() * .012;
    const z = (i - (4-layer)/2) * .059 + (rand() - .5) * .032;
    const roll = (rand() - .5) * .28, pitch = (rand() - .5) * .32;
    return {
      loose: new T.Vector3(x,y,z),
      looseTurn: new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,"XZY")),
      size: new T.Vector3(length,thick,thick),
      color: new T.Color(PALETTE[Math.floor(rand() * PALETTE.length)]),
    };
  })).flat();
}

function bamboo() {
  // Local origin is the visible pointed tip. The handle trails the contact line.
  const wood = new T.CylinderGeometry(.013,.016,.86,8).translate(0,-.485,0);
  const tip = new T.ConeGeometry(.013,.055,8).translate(0,-.0275,0);
  for (const part of [wood,tip]) {
    const p = part.getAttribute("position"), colors = new Float32Array(p.count * 3);
    const tan = new T.Color(0xf5d18a), toast = new T.Color(0x9d5825), tint = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const angle = Math.atan2(p.getZ(i),p.getX(i));
      tint.copy(tan).lerp(toast,.26 + .23 * Math.sin(angle*2+.8) + .07 * Math.sin(p.getY(i)*11));
      tint.toArray(colors,i*3);
    }
    part.setAttribute("color",new T.BufferAttribute(colors,3));
  }
  const geometry = mergeGeometries([wood,tip]);
  wood.dispose(); tip.dispose();
  if (!geometry) throw new Error("Could not bake fries skewer.");
  const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));
  mesh.name = "Bamboo skewer tip";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.quaternion.setFromUnitVectors(UP,AXIS);
  mesh.visible = false;
  return mesh;
}

/** Same twelve fries travel from the player’s raw holder through the finished handover. */
export function createFriesSkewerPortion() {
  const root = new T.Group();
  root.name = "Fries portion";
  const pieces = portions();
  const geometry = new RoundedBoxGeometry(1,1,1,1,.16);
  const p = geometry.getAttribute("position"), colors = new Float32Array(p.count * 3);
  const pale = new T.Color(0xffffff), toast = new T.Color(0xb0724a), tint = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const ends = T.MathUtils.smoothstep(Math.abs(p.getX(i)),.21,.50);
    tint.copy(pale).lerp(toast,ends*.40).multiplyScalar(p.getY(i) < 0 ? .80 : 1);
    tint.toArray(colors,i*3);
  }
  geometry.setAttribute("color",new T.BufferAttribute(colors,3));
  const material = new T.MeshStandardMaterial({vertexColors:true,roughness:.58});
  const fries = new T.InstancedMesh(geometry, material, pieces.length);
  fries.name = "Twelve fries";
  fries.castShadow = fries.receiveShadow = true;
  fries.boundingSphere = new T.Sphere(new T.Vector3(), .62);
  fries.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const wood = bamboo();
  root.add(fries,wood);

  const positions = pieces.map((_,i) => (i-(pieces.length-1)/2)*SPACING);
  const target = positions.map(s => CENTER.clone().addScaledVector(AXIS,s));
  const angles = positions.map((_,i) => -1.28 + (i%3 - 1)*.21);
  const aim = new T.Quaternion(), tilt = new T.Euler(), temp = new T.Vector3(), turn = new T.Quaternion();
  const matrix = new T.Matrix4();
  let elapsed = -1, done = false, disposed = false;

  function arrange(time: number) {
    const collect = T.MathUtils.smoothstep(time,0,.13);
    const insert = T.MathUtils.smoothstep(time,.13,.51);
    // The tip starts outside all 12 food centers, then travels along their axis.
    const tip = T.MathUtils.lerp(positions[0] - .096,positions[positions.length-1] + .087,insert);
    wood.position.copy(CENTER).addScaledVector(AXIS,tip);
    pieces.forEach((fry,i)=>{
      const pressure = T.MathUtils.clamp((tip - positions[i])/.073,0,1);
      const wobble = .13 * Math.sin(Math.PI*pressure) * (1-pressure);
      temp.copy(fry.loose).lerp(target[i],collect);
      temp.y += .032 * Math.sin(collect*Math.PI) * (.65 + (i%3)*.15);
      aim.setFromEuler(tilt.set(.16 + (i%2)*.10,angles[i]+wobble,(i%3-1)*.11));
      turn.copy(fry.looseTurn).slerp(aim,collect);
      matrix.compose(temp,turn,fry.size);
      fries.setMatrixAt(i,matrix);
    });
    fries.instanceMatrix.needsUpdate = true;
  }

  pieces.forEach((fry,i) => fries.setColorAt(i,fry.color));
  if (fries.instanceColor) fries.instanceColor.needsUpdate = true;
  arrange(0);

  return {
    root,
    get state(): "loose" | "threading" | "ready" {
      return elapsed < 0 ? "loose" : done ? "ready" : "threading";
    },
    beginPrep(reducedMotion: boolean): boolean {
      if (disposed || elapsed >= 0) return false;
      elapsed = reducedMotion ? END : 0;
      wood.visible = true;
      arrange(elapsed);
      done = elapsed === END;
      return true;
    },
    update(dt: number, reducedMotion: boolean) {
      if (disposed || elapsed < 0 || done) return false;
      if (reducedMotion) elapsed = END;
      else if (Number.isFinite(dt) && dt > 0) elapsed = Math.min(END,elapsed+dt);
      arrange(elapsed);
      done = elapsed === END;
      return done;
    },
    reset() {
      if (disposed || elapsed < 0) return;
      elapsed = -1;
      done = false;
      wood.visible = false;
      arrange(0);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      fries.dispose();
      geometry.dispose();
      material.dispose();
      wood.geometry.dispose();
      wood.material.dispose();
    },
  };
}
