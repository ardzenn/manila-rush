import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const milk = 0xfff2cd, jade = 0x007c68, silver = 0xbad2d9, ice = 0xd9fff0
const red = 0xf33720, ink = 0x34202a

export function createCondiments(): THREE.Group {
  const group = new THREE.Group()
  group.name = 'Buko pandan & sawsawan'
  group.position.y = 1
  const solid: THREE.BufferGeometry[] = []
  const glass: THREE.BufferGeometry[] = []
  function put(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, transparent = false) {
    const geo = g.index ? g.toNonIndexed() : g
    const rgb = new THREE.Color(color)
    const data = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i)
    geo.setAttribute('color', new THREE.BufferAttribute(data, 3))
    geo.deleteAttribute('uv')
    ;(transparent ? glass : solid).push(geo.translate(x, y, z))
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=.012,clear=false) {
    put(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,clear)
  }
  function cyl(x:number,y:number,z:number,r:number,h:number,c:number,top=r,clear=false) {
    put(new THREE.CylinderGeometry(top,r,h,20),c,x,y,z,clear)
  }
  function rod(a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, r:number, color:number) {
    const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
    const g = new THREE.CylinderGeometry(r,r,v.length(),7).translate(0,v.length()/2,0)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()))
    put(g,color,...a)
  }
  function label(text:string,x:number,y:number,z:number,w:number,h:number,bg:string,fg:string) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 160
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0,0,512,160)
    ctx.strokeStyle = ctx.fillStyle = fg
    ctx.lineWidth = 7
    ctx.strokeRect(8,8,496,144)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = 'italic 1000 109px sans-serif'
    ctx.fillText(text,256,85,467)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}))
    panel.position.set(x,y,z)
    group.add(panel)
  }

  // Insulated cooler with a recessed drip grate, floating ice and diced jelly.
  const x = -2.69
  box(x,.099,-.12,.77,.198,.72,jade,.04)
  box(x,.21,-.12,.8,.06,.725,milk)
  box(x,.635,-.12,.746,.8,.69,ice,.045,true)
  box(x,.57,-.12,.72,.674,.662,0x8be569,.04)
  box(x,.91,-.12,.706,.04,.65,0xc7ffa6)
  for (let i=0;i<22;i++) {
    const a = i*2.4
    const g = new THREE.BoxGeometry(.076,.067,.058).rotateZ(a).rotateY(a*.57)
    if (i<12) put(g,i%3 ? 0x2aaf59 : milk,x+.3*Math.cos(a),.32+(i%5)*.124,.198)
    else put(g,ice,x+.26*Math.sin(a),.93,.23*Math.cos(a)-.12)
  }
  box(x,1.045,-.12,.792,.075,.734,jade,.031)
  box(x,1.091,-.12,.736,.028,.668,0x38c694)
  box(x,1.14,-.12,.26,.085,.092,jade,.024)
  box(x,.027,.398,.46,.054,.36,jade)
  for(let n=-4;n<=4;n++) box(x+n*.044,.06,.397,.023,.014,.27,silver)
  rod([x,.32,.221],[x,.32,.417],.046,milk)
  cyl(x,.31,.41,.051,.138,milk)
  cyl(x,.249,.41,.032,.055,ink)
  box(x,.402,.41,.153,.053,.055,red)
  label('BUKO PANDAN',x,.65,.234,.674,.207,'#006953','#fff5be')

  // Staggered squeeze bottles behind the open sauce jars.
  for (const [bx,bz,c,h] of [[2.45,-.43,0xffac19,.47],[2.76,-.414,red,.55],[3.043,-.35,0xf1d582,.405]]) {
    cyl(bx,h/2,bz,.131,h,c,.122)
    cyl(bx,h+.044,bz,.122,.088,c,.075)
    cyl(bx,h+.111,bz,.081,.049,milk)
    cyl(bx,h+.21,bz,.048,.15,c,.016)
    cyl(bx,h*.54,bz,.131,.125,milk)
    cyl(bx,h*.54,bz,.132,.059,c)
  }
  for (const [i,j] of [
    {x:2.491,z:.024,c:0xffbd50,name:'SUKA',tilt:-.124},
    {x:2.504,z:.426,c:0x632413,name:'TAMIS',tilt:.069},
    {x:2.962,z:.327,c:0xcf2816,name:'SILI',tilt:.101}
  ].entries()) {
    const {x,z,c,name,tilt} = j
    cyl(x,.164,z,.174,.328,ice,.185,true)
    cyl(x,.135,z,.162,.245,c,.17)
    cyl(x,.015,z,.172,.03,silver)
    put(new THREE.TorusGeometry(.182,.014,6,26).rotateX(Math.PI/2),silver,x,.331,z)
    for(let n=0;n<15;n++){
      const angle=n*2.4, radius=.036+.007*n
      const tint = i===1 ? 0xa54923 : [red,milk,0x699822,0xff6323][n%4]
      put(new THREE.SphereGeometry(.015,6,4).scale(1.7,.66,1).rotateY(angle*.34),
          tint,x+radius*Math.sin(angle),.26,z+radius*Math.cos(angle))
    }
    rod([x,.239,z],[x+tilt,.57,z-.102],.011,silver)
    rod([x+tilt*.81,.51,z-.083],[x+tilt*1.27,.656,z-.128],.021,i===2 ? red : ink)
    put(new THREE.SphereGeometry(.052,12,6).scale(1,.48,1.28),silver,x,.254,z)
    label(name,x,.15,z+.185,.244,.088,'#fff0bb','#841d26')
  }
  // Slightly splayed skewers in a ribbed tin.
  cyl(3.003,.176,-.051,.114,.352,silver,.132)
  cyl(3.003,.353,-.051,.125,.007,ink)
  for(let n=0;n<5;n++) cyl(3.003,.046+n*.061,-.051,.121+n*.003,.014,ice)
  for(let i=0;i<27;i++){
    const a=i*2.4, dx=.019*Math.sqrt(i)*Math.sin(a), dz=.019*Math.sqrt(i)*Math.cos(a)
    rod([3.003+dx,.345,-.051+dz],[3.003+dx*1.74,.76+.075*Math.cos(i*1.8),-.051+dz*1.65],
        .008,[0xffce78,0xfce3a1,0xc98b44][i%3])
  }
  const opaque = new THREE.Mesh(mergeGeometries(solid),
      new THREE.MeshStandardMaterial({vertexColors:true,roughness:.34}))
  opaque.castShadow = opaque.receiveShadow = true
  group.add(opaque,new THREE.Mesh(mergeGeometries(glass),
      new THREE.MeshStandardMaterial({vertexColors:true,roughness:.09,transparent:true,opacity:.2,depthWrite:false})))
  return group
}
