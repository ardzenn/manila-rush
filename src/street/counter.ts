import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Body, recessed panels, highlight. The same colors repeat on the order tabs.
const finishes = [
  [0x008b88, 0x075460, 0x64e3c0],
  [0xe95942, 0x962d39, 0xffad69],
  [0x5862bc, 0x373565, 0xa3b3ff],
]
const cream = 0xffefbc
const gold = 0xffbc36
const ink = 0x35213a

export function createCounter(index: number): THREE.Group {
  const [paint, shade, light] = finishes[index]
  const group = new THREE.Group()
  group.name = `Pickup ${index + 1}`

  // Bake the static detail into one colored mesh per counter.
  const parts: THREE.BufferGeometry[] = []
  function add(geo: THREE.BufferGeometry, hex: number, x: number, y: number, z: number) {
    const part = geo.index ? geo.toNonIndexed() : geo
    const color = new THREE.Color(hex)
    const colors = new Float32Array(part.getAttribute('position').count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    part.deleteAttribute('uv')
    parts.push(part.translate(x, y, z))
  }
  function slab(w: number, h: number, d: number, radius: number, hex: number,
                x: number, y: number, z = 0) {
    add(new RoundedBoxGeometry(w, h, d, 1, radius), hex, x, y, z)
  }

  // Recessed kick plate, ribbed enamel and a bullnose serving ledge.
  slab(2.98, .14, .63, .03, ink, 0, .07)
  slab(3.14, .75, .71, .055, shade, 0, .485)
  for (let i = -5; i <= 5; i++) {
    slab(.263, .62, .067, .028, paint, i * .274, .49, .36)
  }
  slab(3.17, .065, .76, .02, light, 0, .15)
  slab(3.23, .075, .79, .025, ink, 0, .83)
  slab(3.35, .13, .846, .045, cream, 0, .935)
  slab(3.32, .035, .85, .014, gold, 0, .92)

  // Geometric sunbursts on either side of the number plate.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4
      add(new THREE.BoxGeometry(.035, i % 2 ? .07 : .11, .016).rotateZ(-a),
        cream, sign * .98 + .157 * Math.sin(a), .49 + .157 * Math.cos(a), .402)
    }
    add(new THREE.CylinderGeometry(.082, .082, .026, 16).rotateX(Math.PI / 2),
      gold, sign * .98, .49, .402)
  }

  // Custom block numerals are legible from both the aisle and overhead.
  const digits = [
    [[-.105,.11],[-.012,.2],[.06,.2],[.06,-.2],[-.03,-.2],[-.03,.075],[-.055,.045]],
    [[-.13,.2],[.087,.2],[.13,.155],[.13,.01],[.044,-.055],[-.04,-.086],[-.04,-.11],[.13,-.11],[.13,-.2],[-.13,-.2],[-.13,-.04],[.04,.052],[.04,.11],[-.13,.11]],
    [[-.13,.2],[.084,.2],[.13,.152],[.13,.04],[.093,0],[.13,-.04],[.13,-.15],[.08,-.2],[-.13,-.2],[-.13,-.11],[.04,-.11],[.04,-.04],[-.08,-.04],[-.08,.04],[.04,.04],[.04,.11],[-.13,.11]],
  ]
  const shape = new THREE.Shape(digits[index].map(([x, y]) => new THREE.Vector2(x, y)))
  slab(.69, .58, .056, .028, cream, 0, .49, .395)
  add(new THREE.ShapeGeometry(shape), shade, 0, .49, .425)
  slab(.52, .036, .56, .018, paint, -1.29, 1.015)
  add(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), cream, -1.29, 1.035, 0)

  // Suka and banana ketchup in a small tray with tapered squeeze tops.
  slab(.55, .065, .35, .03, shade, 1.28, 1.033, -.075)
  for (const [x, z, color] of [[1.16, -.12, 0xffcf65], [1.4, -.04, 0xe4382e]]) {
    const layer = (base: number, top: number, h: number, y: number, tint: number) =>
      add(new THREE.CylinderGeometry(top, base, h, 12), tint, x, y + h / 2, z)
    layer(.09, .09, .27, 1.065, color)
    layer(.092, .092, .09, 1.14, cream)
    layer(.09, .055, .052, 1.335, color)
    layer(.062, .062, .042, 1.387, ink)
    layer(.035, .012, .095, 1.429, cream)
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .48 }))
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
  return group
}
