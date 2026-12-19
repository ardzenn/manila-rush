import * as T from "three";

import {districtIndex,districts} from "./district-labels";
export {districtIndex,districts} from "./district-labels";

const signPaint = [
  ["#563541", "#f4c564", "#fff1cd"],
  ["#842b38", "#ffb767", "#fff4d9"],
  ["#235463", "#9dd8cb", "#fff4d9"],
  ["#594064", "#e8b6db", "#fff1cd"],
  ["#385641", "#f3ce85", "#fff1cd"],
] as const;

// One static prop, one draw call. Repaint only when changing districts.
export function createDistrictPlacard() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(3.02, .755), new T.MeshBasicMaterial({map: texture}));
  sign.name = "Market district placard";
  sign.position.set(3.62, 1.32, -6.70);
  let painted = -1;

  function setDay(day: number) {
    const i = districtIndex(day);
    if (i === painted) return;
    painted = i;
    const [base, trim, copy] = signPaint[i];
    ctx.fillStyle = "#19222b";
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = base;
    ctx.fillRect(5, 5, 502, 118);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 488, 104);
    ctx.fillStyle = trim;
    for (const x of [26, 486]) {
      ctx.fillRect(x - 4, 63, 8, 2);
      ctx.fillRect(x - 1, 60, 2, 8);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = trim;
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("PAMILIHAN  /  MAYNILA", 256, 35);
    ctx.fillStyle = copy;
    ctx.font = '900 61px "Lilita One", sans-serif';
    ctx.fillText(districts[i].toUpperCase(), 256, 94, 432);
    texture.needsUpdate = true;
  }
  setDay(1);
  return {sign, setDay};
}
