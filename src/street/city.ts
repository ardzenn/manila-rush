import * as THREE from "three";

const ink = "#17263e";
const steel = "#365378";
const ivory = "#fff1cc";
const gold = "#ffc547";
const coral = "#ef4c46";
const teal = "#0e959d";

function canvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Paint the complete ceramic surface once, including the inlaid border.
// Keeping the grout in the texture avoids flicker at shallow camera angles.
function baldosa(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1152;
  const g = c.getContext("2d")!;
  g.fillStyle = "#73989b";
  g.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 21; col++) {
      const x = 16 + col * 96;
      const y = row * 96;
      g.fillStyle = (row + col) % 2 ? "#cde1d6" : "#f2e9ca";
      g.fillRect(x + 1, y + 1, 94, 94);
      g.fillStyle = "#ffffe3a8";
      g.fillRect(x + 1, y + 1, 94, 3);
      g.fillRect(x + 1, y + 1, 3, 94);
      g.fillStyle = "#39828a25";
      g.fillRect(x + 1, y + 92, 94, 3);
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.fillStyle = "#46858a";
      g.fillRect(-12, -12, 24, 24);
      g.fillStyle = "#f9da85";
      g.fillRect(-6, -6, 12, 12);
      g.restore();
    }
  }
  for (let edge = 0; edge < 4; edge++) {
    const w = edge % 2 ? c.height : c.width;
    g.fillStyle = "#165267";
    g.fillRect(0, 0, w, 42);
    g.fillStyle = "#f6bd46";
    g.fillRect(0, 4, w, 4);
    g.fillRect(0, 34, w, 4);
    for (let x = 16; x < w; x += 32) {
      g.save();
      g.translate(x, 21);
      g.rotate(Math.PI / 4);
      g.fillStyle = x % 64 === 16 ? ivory : "#e85d46";
      g.fillRect(-7, -7, 14, 14);
      g.restore();
    }
    g.translate(w, 0);
    g.rotate(Math.PI / 2);
  }
  const light = g.createLinearGradient(0, 0, c.width, 490);
  light.addColorStop(0, "#39467039");
  light.addColorStop(0.25, "#ffd78e21");
  light.addColorStop(0.74, "#ffd78e21");
  light.addColorStop(1, "#39467039");
  g.fillStyle = light;
  g.fillRect(0, 0, c.width, c.height);
  return canvasTexture(c);
}

// A single atlas for the hand-painted fascias.
const shops = [
  ["PANADERYA", "#287fa2", "#f29762"],
  ["ALING FE • SARI-SARI", "#c63752", "#34abb2"],
  ["LUTONG BAHAY", "#157a84", "#ffb24c"],
  ["PANDESAL", "#c83e37", "#f99c75"],
  ["TINDÁHAN", "#137190", "#ffcb66"],
  ["PANCITERIA", "#d94b42", "#6bc8be"],
  ["KAPE'T GATAS", "#246579", "#fa8367"],
] as const;

function storefrontAtlas(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 128 * shops.length;
  const g = c.getContext("2d")!;
  for (const [name, color] of shops) {
    g.fillStyle = color;
    g.fillRect(0, 0, 768, 128);
    g.strokeStyle = gold;
    g.lineWidth = 5;
    g.strokeRect(9, 9, 750, 110);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = 'italic 900 87px "Lilita One", "Arial Black", sans-serif';
    g.fillStyle = ink;
    g.fillText(name, 388, 75, 615);
    g.fillStyle = ivory;
    g.fillText(name, 384, 69, 615);
    g.fillStyle = gold;
    for (const x of [45, 723]) {
      g.save();
      g.translate(x, 64);
      g.rotate(Math.PI / 4);
      g.fillRect(-16, -16, 32, 32);
      g.restore();
    }
    g.translate(0, 128);
  }
  return canvasTexture(c);
}

export function createCity(): THREE.Group {
  const city = new THREE.Group();
  city.name = "Maynila • street market";
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const cube = new THREE.BoxGeometry();
  const rod = new THREE.CylinderGeometry(1, 1, 1, 8);
  const lamp = new THREE.SphereGeometry(1, 8, 6);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const point = new THREE.Vector3();
  const tint = new THREE.Color();

  // Bake every solid into a single indexed mesh, sharing one material.
  function bake(geometry: THREE.BufferGeometry, color: string) {
    const start = positions.length / 3;
    const { position, normal } = geometry.attributes;
    tint.set(color);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(matrix);
      positions.push(point.x, point.y, point.z);
      point.fromBufferAttribute(normal, i).applyQuaternion(rotation);
      normals.push(point.x, point.y, point.z);
      colors.push(tint.r, tint.g, tint.b);
    }
    const index = geometry.index!;
    for (let i = 0; i < index.count; i++) indices.push(start + index.getX(i));
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, tilt = 0) {
    rotation.setFromAxisAngle(axisX, tilt);
    matrix.compose(point.set(x, y, z), rotation, scale.set(w, h, d));
    bake(cube, color);
  }
  function bulb(x: number, y: number, z: number, size: number, color: string) {
    rotation.identity();
    matrix.compose(point.set(x, y, z), rotation, scale.set(size, size * 1.28, size));
    bake(lamp, color);
  }
  const axisX = new THREE.Vector3(1, 0, 0);
  const axisY = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  function cable(a: THREE.Vector3, b: THREE.Vector3, r: number, color = ink) {
    dir.subVectors(b, a);
    const length = dir.length();
    rotation.setFromUnitVectors(axisY, dir.normalize());
    matrix.compose(point.lerpVectors(a, b, 0.5), rotation, scale.set(r, length, r));
    bake(rod, color);
  }

  // Raised concrete apron, painted in three layers like a cutaway maquette.
  box(0, -0.44, 0.5, 16.15, 0.48, 9.15, ink);
  box(0, -0.21, 0.5, 16.12, 0.10, 9.12, gold);
  box(0, -0.09, 0.5, 16.06, 0.16, 9.06, "#197180");
  for (let x = -7.8; x < 8; x += 0.4) box(x, -0.445, 5.08, 0.28, 0.31, 0.025, steel);
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshStandardMaterial({
    map: baldosa(), roughness: 0.83,
  }));
  tiles.rotation.x = -Math.PI / 2;
  tiles.position.z = 0.5;
  tiles.receiveShadow = true;
  city.add(tiles);

  // Perimeter docks keep the whole tiled area walkable. The lamps and
  // delivery crates sit outside the stall, clear of passenger silhouettes.
  for (const side of [-1, 1]) {
    const x = side * 8.62;
    box(x, -0.39, -2.38, 1.14, 0.52, 3.2, ink);
    box(x, -0.12, -2.38, 1.14, 0.09, 3.2, "#8494ac");
    box(x, 0.09, -3.56, 0.39, 0.32, 0.39, steel);
    box(x, 1.32, -3.56, 0.125, 2.5, 0.125, ink);
    box(x, 2.36, -3.56, 0.25, 0.08, 0.25, gold);
    box(x, 2.68, -3.56, 0.41, 0.52, 0.41, "#ffdf79");
    for (const dx of [-0.2, 0.2]) {
      for (const dz of [-0.2, 0.2]) box(x + dx, 2.68, -3.56 + dz, 0.04, 0.56, 0.04, ink);
    }
    for (const y of [2.4, 2.96]) box(x, y, -3.56, 0.57, 0.08, 0.57, ink);
    box(x, 3.05, -3.56, 0.36, 0.11, 0.36, steel);
    bulb(x, 3.15, -3.56, 0.07, gold);
    for (const [z, color] of [[-2.59, coral], [-1.53, teal]] as const) {
      box(x, 0.16, z, 0.84, 0.45, 0.87, color);
      for (const y of [0.01, 0.36]) box(x, y, z, 0.9, 0.08, 0.93, color);
      box(x, 0.17, z + 0.44, 0.41, 0.09, 0.03, ink);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          box(x + 0.245 * i, 0.42, z + 0.25 * j, 0.17, 0.18, 0.17, "#15354a");
          box(x + 0.245 * i, 0.54, z + 0.25 * j, 0.105, 0.1, 0.105, gold);
        }
      }
    }
  }

  // Asphalt, crossing and alternating curb stones.
  box(0, -0.435, -6.5, 36, 0.51, 5, "#46526b");
  for (let x = -17; x <= 17; x += 2) {
    box(x, -0.17, -6.55, 1.06, 0.013, 0.08, "#ecd6a6");
    box(x, -0.17, -4.29, 1.99, 0.013, 0.065, gold);
  }
  for (const x of [-7.3, 7.3]) {
    for (let i = 0; i < 8; i++) box(x, -0.16, -8.62 + i * 0.55, 1.22, 0.03, 0.32, "#efebd3");
  }
  box(0, -0.37, -9.7, 36, 0.68, 1.78, "#9d99a0");
  for (let i = 0; i < 60; i++) {
    box(i * 0.6 - 17.7, -0.1, -8.83, 0.59, 0.2, 0.23, i % 2 ? ink : gold);
  }

  const signs: number[] = [];
  const uvs: number[] = [];
  const signIndices: number[] = [];
  shops.forEach(([, accent, plaster], i) => {
    const x = (i - 3) * 4.45;
    const roof = 4.45 + (i * 7 % 5) * 0.38;
    box(x, roof / 2 - 0.12, -11.55, 4.44, roof + 0.24, 3.92, plaster);
    box(x, 0.8, -9.55, 4.12, 1.65, 0.13, ink);
    // Sliding capiz panes, wood muntins, and warm windows.
    for (let j = 0; j < 4; j++) {
      const px = x - 1.44 + j * 0.96;
      box(px, 3.32, -9.54, 0.94, 1.29, 0.18, steel);
      box(px, 3.33, -9.43, 0.81, 1.11, 0.07, (j + i) % 3 ? "#97cada" : "#ffe199");
      box(px, 3.33, -9.38, 0.045, 1.15, 0.05, steel);
      box(px, 3.34, -9.38, 0.86, 0.05, 0.05, steel);
    }
    box(x, 2.59, -9.37, 4.46, 0.12, 0.44, ivory);
    box(x, roof, -11.45, 4.45, 0.19, 4.78, accent, 0.1);
    for (let j = 0; j < 12; j++) {
      box(x - 2.09 + j * 0.37, roof + 0.1, -11.45, 0.04, 0.05, 4.78, steel, 0.1);
    }

    // Tins, bottles and a row of hanging sachets under the awning.
    box(x, 0.32, -9.29, 3.95, 0.69, 0.56, accent);
    box(x, 0.66, -9.24, 4.04, 0.09, 0.72, ivory);
    const goods = [coral, gold, teal, "#ee9246", ivory];
    for (let j = 0; j < 15; j++) {
      const px = x - 1.77 + j * 0.25;
      const h = 0.17 + (j * 7 % 4) * 0.052;
      box(px, 0.7 + h / 2, -9.16, 0.175, h, 0.17, goods[(i + j) % goods.length]);
      if (j < 4 || j > 10) box(px, 1.22, -9.13, 0.18, 0.3, 0.05, goods[(i + j + 2) % goods.length]);
    }
    for (let j = 0; j < 12; j++) {
      const px = x - 2.035 + j * 0.37;
      const color = j % 2 ? ivory : accent;
      box(px, 1.55, -9.12, 0.373, 0.09, 1.04, color, 0.33);
      box(px, 1.33, -8.64, 0.373, 0.16, 0.08, color);
    }
    box(x, 2.045, -9.38, 4.33, 0.77, 0.36, ink);
    const u = 1 - i / shops.length;
    const v = 1 - (i + 1) / shops.length;
    signs.push(x - 2.08, 1.71, -9.19, x + 2.08, 1.71, -9.19, x + 2.08, 2.38, -9.19, x - 2.08, 2.38, -9.19);
    uvs.push(0, v, 1, v, 1, u, 0, u);
    const n = i * 4;
    signIndices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const lettering = new THREE.BufferGeometry();
  lettering.setAttribute("position", new THREE.Float32BufferAttribute(signs, 3));
  lettering.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  lettering.setIndex(signIndices);
  city.add(new THREE.Mesh(lettering, new THREE.MeshBasicMaterial({ map: storefrontAtlas() })));

  // Low-slung market festoons with separate parallel utility lines.
  for (const x of [-11.12, -2.22, 6.68, 15.58]) {
    box(x, 1.55, -8.97, 0.115, 3.22, 0.115, ink);
    box(x, 2.85, -8.97, 0.11, 0.09, 0.82, steel);
    box(x, 0.36, -8.97, 0.21, 0.8, 0.21, "#595970");
    if (x > 15) continue;
    for (const z of [-9.24, -8.74, -8.45]) {
      let last: THREE.Vector3 | undefined;
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const fiesta = z === -8.45;
        const y = (fiesta ? 2.58 : 2.95) - (fiesta ? 0.86 : 0.43) * 4 * t * (1 - t);
        const p = new THREE.Vector3(x + 8.9 * t, y, z);
        if (last) cable(last, p, 0.014);
        if (fiesta && i % 2 === 1) {
          box(p.x, y - 0.04, z, 0.075, 0.095, 0.075, ink);
          bulb(p.x, y - 0.135, z, 0.082, i % 4 === 1 ? "#fff396" : "#ff795c");
        }
        last = p;
      }
    }
  }

  const solids = new THREE.BufferGeometry();
  solids.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  solids.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  solids.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  solids.setIndex(indices);
  const blocks = new THREE.Mesh(solids, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  city.add(blocks);
  return city;
}
