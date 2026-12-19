import * as T from "three";
import {
  FRIES_POWDER_ANCHOR, FRIES_POWDER_APPLIED_EVENT, type FriesPowderAppliedDetail,
} from "./foodRoute";

const GRAINS = 34;
const MAX_AGE = .61;

const MOUTH = [
  new T.Vector3(0,-.004,0), new T.Vector3(.046,-.004,0),
  new T.Vector3(-.046,-.004,0), new T.Vector3(0,-.004,.046),
  new T.Vector3(0,-.004,-.046),
];

function makeShaker() {
  // Origin is the perforated cap, not the bottle center, so the dust leaves the real mouth.
  const root = new T.Group();
  root.name = "Handheld fries seasoning shaker";
  root.visible = false;
  const tin = new T.MeshStandardMaterial({color:0xbca88a,roughness:.48,metalness:.42});
  const enamel = new T.MeshStandardMaterial({color:0x9d3024,roughness:.53,metalness:.10});
  const paper = new T.MeshStandardMaterial({color:0xffd58c,roughness:.88});
  const hole = new T.MeshStandardMaterial({color:0x342b27,roughness:.93});
  const hand = new T.MeshStandardMaterial({color:0x9f6442,roughness:.85});
  const cuff = new T.MeshStandardMaterial({color:0x293e48,roughness:.88});
  const binding = new T.MeshStandardMaterial({color:0x526065,roughness:.78});
  const materials = [tin,enamel,paper,hole,hand,cuff,binding];
  const geometries: T.BufferGeometry[] = [];
  function mesh(name: string, geometry: T.BufferGeometry, material: T.MeshStandardMaterial, x: number, y: number, z: number) {
    const o = new T.Mesh(geometry,material);
    o.name = name;
    o.position.set(x,y,z);
    root.add(o);
    geometries.push(geometry);
    return o;
  }
  mesh("Perforated shaker cap",new T.CylinderGeometry(.116,.125,.047,18),tin,0,.0235,0);
  mesh("Enamel shaker body",new T.CylinderGeometry(.111,.117,.216,18),enamel,0,.143,0);
  mesh("Paper seasoning band",new T.CylinderGeometry(.118,.121,.084,18,1,true),paper,0,.139,0);
  mesh("Rolled base rim",new T.CylinderGeometry(.108,.115,.027,18),tin,0,.253,0);
  for (const opening of MOUTH) {
    mesh("Powder opening",new T.CircleGeometry(.010,9).rotateX(Math.PI/2),hole,opening.x,opening.y+.002,opening.z);
  }

  const palm = mesh("Vendor's palm",new T.SphereGeometry(1,12,8),hand,-.119,.189,.048);
  palm.scale.set(.097,.099,.083);
  for (let i=0; i<4; i++) {
    const finger = mesh("Fingers curl around the shaker",new T.CapsuleGeometry(.020,.055-i*.006,3,8),
      hand,-.075-i*.008,.218-i*.036,.110+i*.004);
    finger.rotation.z = -1.12;
  }
  const thumb = mesh("Opposing thumb",new T.CapsuleGeometry(.027,.055,3,8),hand,-.111,.233,-.052);
  thumb.rotation.z = -.62;

  function sleeve(name: string, a: T.Vector3, b: T.Vector3, near: number, far: number, m: T.MeshStandardMaterial) {
    const along = b.clone().sub(a), midpoint = a.clone().addScaledVector(along,.5);
    const o = mesh(name,new T.CylinderGeometry(far,near,along.length(),12),m,midpoint.x,midpoint.y,midpoint.z);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),along.normalize());
  }
  const wrist = new T.Vector3(-.167,.189,.104);
  const hem = new T.Vector3(-.259,.198,.218);
  const shoulderSide = new T.Vector3(-.598,.235,.612);
  sleeve("Vendor wrist",wrist,hem,.049,.061,hand);
  sleeve("Rolled vendor cuff",hem,wrist.clone().lerp(shoulderSide,.30),.076,.088,binding);
  sleeve("Vendor sleeve",wrist.clone().lerp(shoulderSide,.28),shoulderSide,.083,.117,cuff);
  return {
    root,
    dispose() {
      root.removeFromParent();
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
    },
  };
}

function shakerPose(t: number, position: T.Vector3, q: T.Quaternion, euler: T.Euler) {
  const enter = T.MathUtils.smoothstep(t,0,.105), withdraw = T.MathUtils.smoothstep(t,.435,MAX_AGE);
  const tapping = T.MathUtils.smoothstep(t,.08,.14)*(1-T.MathUtils.smoothstep(t,.28,.395));
  const cycle = (t-.105)*Math.PI*25;
  const tap = Math.sin(cycle)*tapping;
  position.set(
    -.036-.29*(1-enter)-.23*withdraw+.067*tap,
    .396+.19*(1-enter)+.13*withdraw+.022*Math.cos(cycle)*tapping,
    .055+.20*(1-enter)+.24*withdraw,
  );
  q.setFromEuler(euler.set(-.92+.081*tap,-.13,-.33+.11*tap));
}

function makeGrainTexture() {
  const side = 16;
  const pixels = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const u = (x + .5 - side / 2) / (side / 2);
      const v = (y + .5 - side / 2) / (side / 2);
      const ridge = Math.hypot(u + .14 * v, v * 1.14);
      const coverage = T.MathUtils.clamp((.93 - ridge) / .39, 0, 1);
      pixels.set([255, 255, 255, Math.round(255 * coverage * coverage)], 4 * (y * side + x));
    }
  }
  const texture = new T.DataTexture(pixels, side, side);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// One batch, driven by the stall's gameplay clock. All positions are relative
// to the actual plated fries on the next frame, not to the overlay label.
export function createFriesPowderVfx(scene: T.Scene, stage: HTMLElement, fries: T.Object3D) {
  const doc = stage.ownerDocument;
  const motion = doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)");
  const texture = makeGrainTexture();
  const positions = new T.BufferAttribute(new Float32Array(GRAINS * 3), 3).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(GRAINS * 4), 4).setUsage(T.DynamicDrawUsage);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const material = new T.PointsMaterial({
    map: texture, size: .047, sizeAttenuation: true, vertexColors: true,
    transparent: true, depthWrite: false, depthTest: true,
  });
  const dust = new T.Points(geometry, material);
  dust.name = "Fries seasoning dust";
  dust.visible = false;
  dust.frustumCulled = false;
  const shaker = makeShaker();
  scene.add(dust,shaker.root);

  let seed = 51319;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const particles = Array.from({length: GRAINS}, (_,i) => ({
    delay:.112+(i%3)*.070+random()*.026, flight:.217+random()*.077, mix:random(),
    sway:(random()-.5)*.16, mouth:i%MOUTH.length, aim:i%9, source:new T.Vector3(),
  }));
  const samples = Array.from({length: 9}, () => new T.Vector3());
  const caster = new T.Raycaster(), hits: T.Intersection[] = [];
  const start = new T.Vector3(), end = new T.Vector3(), v = new T.Vector3();
  const q = new T.Quaternion(), euler = new T.Euler();
  const anchor = new T.Vector3();

  function sampleFood() {
    // Nine fixed rays once per burst give a real landing height on the current cooked mesh.
    const pieces = fries.getObjectByName("Twelve fries");
    scene.updateWorldMatrix(true,false);
    pieces?.updateWorldMatrix(true,false);
    for (let i=0; i<samples.length; i++) {
      const x = (i-4)*.063, target = samples[i];
      target.set(x,.033,x*.30);
      if (!pieces) continue;
      for (const spread of [1,.60,0]) {
        const sx=x*spread, sz=(x*.30+((i%3)-1)*.017)*spread;
        scene.localToWorld(start.set(sx,.57,sz).add(dust.position));
        scene.localToWorld(end.set(sx,-.19,sz).add(dust.position));
        caster.far = start.distanceTo(end);
        caster.set(start,end.sub(start).normalize());
        hits.length = 0;
        caster.intersectObject(pieces,false,hits);
        if (!hits.length) continue;
        scene.worldToLocal(target.copy(hits[0].point)).sub(dust.position);
        target.y += .007;
        break;
      }
    }
  }
  const amber = new T.Color(0xec941b), gold = new T.Color(0xffaa36);
  const light = new T.Color(0xffdf84), tint = new T.Color();
  let pending: FriesPowderAppliedDetail | undefined;
  let age = 0, golden = false, disposed = false;

  function clear() {
    pending = undefined;
    dust.visible = shaker.root.visible = false;
    age = 0;
  }

  function seasoning(event: Event) {
    if (event.target !== stage || doc.hidden || motion?.matches || disposed) return;
    const detail = (event as CustomEvent<FriesPowderAppliedDetail | undefined>).detail;
    if (detail?.anchor === FRIES_POWDER_ANCHOR && typeof detail.golden === "boolean") pending = detail;
  }
  function visibility() { if (doc.hidden) clear(); }

  stage.addEventListener(FRIES_POWDER_APPLIED_EVENT, seasoning);
  doc.addEventListener("visibilitychange", visibility);
  motion?.addEventListener("change", clear);

  return {
    update(dt: number, restingFries: boolean) {
      if (disposed) return;
      if (!restingFries || !fries.visible || fries.parent !== scene || doc.hidden || motion?.matches) {
        if (pending || dust.visible) clear();
        return;
      }
      if (pending) {
        golden = pending.golden;
        pending = undefined;
        fries.getWorldPosition(dust.position);
        scene.worldToLocal(dust.position);
        dust.visible = shaker.root.visible = true;
        age = 0;
        sampleFood();
        for (const p of particles) {
          shakerPose(p.delay,v,q,euler);
          p.source.copy(MOUTH[p.mouth]).applyQuaternion(q).add(v);
        }
      } else if (dust.visible && Number.isFinite(dt) && dt > 0) {
        age += dt;
      }
      if (!dust.visible) return;
      if (age >= MAX_AGE) { clear(); return; }

      shakerPose(age,shaker.root.position,shaker.root.quaternion,euler);
      shaker.root.position.add(dust.position);
      scene.worldToLocal(fries.getWorldPosition(anchor));
      const rise = anchor.y-dust.position.y;
      for (let i = 0; i < GRAINS; i++) {
        const p = particles[i], land = samples[p.aim];
        const t = age-p.delay, u = T.MathUtils.clamp(t/p.flight,0,1);
        const side = p.sway*u*(1-u);
        const alpha = t <= 0 ? 0 : .91*Math.min(1,t*58)*(1-T.MathUtils.smoothstep(t/p.flight,.81,1.10));
        positions.setXYZ(i,
          T.MathUtils.lerp(p.source.x,land.x,u)+side,
          T.MathUtils.lerp(p.source.y,land.y+rise,u*u),
          T.MathUtils.lerp(p.source.z,land.z,u)+side*.62,
        );
        tint.copy(golden ? gold : amber).lerp(light,p.mix);
        colors.setXYZW(i,tint.r,tint.g,tint.b,alpha);
      }
      positions.needsUpdate = colors.needsUpdate = true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clear();
      stage.removeEventListener(FRIES_POWDER_APPLIED_EVENT, seasoning);
      doc.removeEventListener("visibilitychange", visibility);
      motion?.removeEventListener("change", clear);
      scene.remove(dust);
      shaker.dispose();
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
