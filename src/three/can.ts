import * as THREE from 'three'
import { FRUIT_LOOK, SHOP_NAME } from '../../shared/shop'
import type { Fruit, Product } from '../../shared/types'

export type CanInfo = Pick<Product, 'name' | 'fruit' | 'juice' | 'notes'>
type Point = [radius: number, height: number]
type Pen = CanvasRenderingContext2D

const CREAM = '#F8F1E2', INK = '#151316', TURN = Math.PI * 2
const LABEL_W = 3072, LABEL_H = 1376
const FONT = '"Inter Tight Variable"'
const blend = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()

/** Null where the browser can't draw pictures, so callers fall back to plain colours. */
function picture(width: number, height: number, draw: (c: Pen) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  if (!pen) return null
  draw(pen)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
function disc(c: Pen, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, TURN)
  c.fill()
}
function write(c: Pen, text: string, x: number, y: number, size: number, room: number, weight = 900, gap = -0.05) {
  c.letterSpacing = `${size * gap}px`
  c.font = `${weight} ${size}px ${FONT}`
  const fit = Math.min(1, room / c.measureText(text).width)
  c.letterSpacing = `${size * fit * gap}px`
  c.font = `${weight} ${size * fit}px ${FONT}`
  c.fillText(text, x, y)
}
function slice(c: Pen, x: number, y: number, r: number, rind: string, flesh: string) {
  disc(c, x, y, r, rind)
  disc(c, x, y, r * 0.91, '#FFF9E3')
  for (let i = 0; i < 9; i++) {
    c.save()
    c.translate(x, y)
    c.rotate(i / 9 * TURN)
    c.fillStyle = flesh
    c.beginPath()
    c.moveTo(0, -r * 0.09)
    c.lineTo(r * 0.245, -r * 0.7)
    c.quadraticCurveTo(r * 0.22, -r * 0.83, 0, -r * 0.84)
    c.quadraticCurveTo(-r * 0.22, -r * 0.83, -r * 0.245, -r * 0.7)
    c.closePath()
    c.fill()
    c.restore()
  }
}
const SLICED: Partial<Record<Fruit, { rind: string, flesh: string }>> = {
  Lemon: { rind: '#FFB400', flesh: '#FFE168' },
  Lime: { rind: '#3E9A0A', flesh: '#C5EC5C' }
}
function badge(c: Pen, fruit: Fruit, x: number, y: number, r: number) {
  const cut = SLICED[fruit]
  if (cut) return slice(c, x, y, r, cut.rind, cut.flesh)
  if (fruit === 'Cherry') {
    c.strokeStyle = CREAM
    c.lineWidth = r * 0.09
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x - r * 0.45, y + r * 0.3)
    c.quadraticCurveTo(x - r * 0.3, y - r * 0.6, x + r * 0.25, y - r * 0.95)
    c.quadraticCurveTo(x + r * 0.55, y - r * 0.4, x + r * 0.5, y + r * 0.2)
    c.stroke()
    disc(c, x - r * 0.46, y + r * 0.46, r * 0.46, CREAM)
    disc(c, x + r * 0.5, y + r * 0.4, r * 0.46, CREAM)
    disc(c, x - r * 0.62, y + r * 0.3, r * 0.1, '#E0163D')
    disc(c, x + r * 0.34, y + r * 0.24, r * 0.1, '#E0163D')
    return
  }
  for (const [dx, dy, size] of [[-0.45, 0.35, 0.5], [0.5, 0.42, 0.46], [0.05, -0.42, 0.52]]) {
    disc(c, x + dx * r, y + dy * r, size * r, CREAM)
    c.save()
    c.translate(x + dx * r, y + dy * r)
    c.fillStyle = '#2A3FD6'
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const reach = (i % 2 ? 0.09 : 0.24) * r, a = i / 10 * TURN
      c.lineTo(Math.cos(a) * reach, Math.sin(a) * reach)
    }
    c.fill()
    c.restore()
  }
}
/** One or two lines, split at the space nearest the middle. */
export function nameLines(name: string): string[] {
  const text = name.trim().replace(/\s+/g, ' '), middle = (text.length - 1) / 2
  const spaces = Array.from(text.matchAll(/ /g), (match) => match.index)
  if (!spaces.length) return [text]
  const at = spaces.reduce((best, space) => Math.abs(space - middle) < Math.abs(best - middle) ? space : best)
  return [text.slice(0, at), text.slice(at + 1)]
}
const look = (fruit: Fruit) => {
  const { colour, shade, text } = FRUIT_LOOK[fruit], dark = text === INK
  return { colour, shade, text, dark, deep: blend(colour, dark ? shade : INK, dark ? 0.75 : 0.25) }
}
const label = (p: CanInfo) => picture(LABEL_W, LABEL_H, (c) => {
  const { colour, text: ink, deep } = look(p.fruit)
  c.fillStyle = colour
  c.fillRect(0, 0, LABEL_W, LABEL_H)
  c.fillStyle = deep
  c.beginPath()
  c.moveTo(0, LABEL_H)
  for (let x = 0; x <= LABEL_W; x += 16) c.lineTo(x, 800 + Math.sin(x / LABEL_W * TURN * 3) * 74 + Math.sin(x / LABEL_W * TURN * 2 + 1) * 40)
  c.lineTo(LABEL_W, LABEL_H)
  c.fill()
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 90; i++) disc(c, random() * LABEL_W, 250 + random() * 1000, 5 + random() ** 3 * 34, blend(colour, '#FFFFFF', 0.32))
  c.textAlign = 'center'
  const [first, second] = nameLines(p.name.toUpperCase())
  const middle = LABEL_W / 2
  badge(c, p.fruit, middle, 420, 250)
  c.fillStyle = ink
  write(c, SHOP_NAME, middle, 122, 74, 700, 800, -0.03)
  write(c, first, middle, second ? 900 : 1010, 262, 790)
  if (second) write(c, second, middle, 1118, 262, 790)
  write(c, 'Sparkling soft drink, 330 ml', middle, 1262, 56, 900, 700, -0.01)
  for (const x of [0, LABEL_W]) {
    write(c, SHOP_NAME, x, 122, 74, 700, 800, -0.03)
    p.notes.forEach((note, i) => write(c, note.toUpperCase(), x, 470 + i * 210, 214, 790))
    write(c, `${p.juice}% real juice`, x, 1100, 74, 800, 700, -0.02)
  }
})

const lathe = (points: Point[], material: THREE.Material) => new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 96), material)
const METAL = new THREE.MeshStandardMaterial({ color: '#DDE1E6', metalness: 1, roughness: 0.24, envMapIntensity: 1.7, side: THREE.DoubleSide })
const DROP = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.04, transparent: true, opacity: 0.42, clearcoat: 1, envMapIntensity: 1.8 })
const TALL = 1.85, WIDE = 0.66
const TOP = TALL / 2, LOW = -TALL / 2
/** The can's outline, from the middle of the base up to the middle of the lid. */
export function canOutline(): Record<'base' | 'foot' | 'side' | 'shoulder' | 'rim' | 'lid', Point[]> {
  return {
    base: [[0, LOW - 0.05], [0.3, LOW - 0.08], [0.46, LOW - 0.17], [0.5, LOW - 0.19], [0.54, LOW - 0.17], [0.61, LOW - 0.1]],
    foot: [[0.61, LOW - 0.1], [0.65, LOW - 0.04], [WIDE, LOW]],
    side: [[WIDE, LOW], [WIDE, TOP]],
    shoulder: [[WIDE, TOP], [0.655, TOP + 0.035], [0.63, TOP + 0.09], [0.565, TOP + 0.19]],
    rim: [[0.565, TOP + 0.19], [0.572, TOP + 0.2], [0.59, TOP + 0.215], [0.592, TOP + 0.24], [0.575, TOP + 0.25], [0.55, TOP + 0.242], [0.535, TOP + 0.17], [0.53, TOP + 0.04]],
    lid: [[0.54, TOP + 0.175], [0.5, TOP + 0.16], [0, TOP + 0.165]]
  }
}
const BODY = new THREE.CylinderGeometry(WIDE, WIDE, TALL, 128, 28, true)
// A second, round-bellied shape that the can blends into while it swells. The ends stay the same, so it still meets the rim.
const BELLY = BODY.clone(), belly = BELLY.attributes.position
for (let i = 0; i < belly.count; i++) {
  const out = 1 + 0.13 * Math.max(0, Math.cos(belly.getY(i) / TALL * Math.PI)) ** 1.3
  belly.setXYZ(i, belly.getX(i) * out, belly.getY(i), belly.getZ(i) * out)
}
BELLY.computeVertexNormals()
BODY.morphAttributes = { position: [belly], normal: [BELLY.attributes.normal] }
const DEW = new THREE.SphereGeometry(1, 14, 10)

export function buildCan(p: CanInfo): THREE.Group {
  const { colour, shade, dark, deep } = look(p.fruit), outline = canOutline(), art = label(p)
  const can = new THREE.Group()
  const paint = { metalness: dark ? 0.12 : 0.3, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: dark ? 0.85 : 1.15 }
  const body = new THREE.Mesh(BODY, new THREE.MeshPhysicalMaterial({ ...(art ? { map: art } : { color: colour }), ...paint }))
  body.rotation.y = Math.PI
  const plain = new THREE.MeshPhysicalMaterial({ color: colour, ...paint })
  const base = new THREE.MeshPhysicalMaterial({ color: deep, ...paint })
  can.add(body)
  can.add(lathe(outline.shoulder, plain))
  can.add(lathe(outline.rim, METAL))
  can.add(lathe([...outline.foot].reverse(), base))
  can.add(lathe([...outline.base].reverse(), METAL))
  const tab = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 12, 32), METAL)
  tab.rotation.x = Math.PI / 2
  tab.scale.set(1, 1.35, 0.7)
  tab.position.set(0, TOP + 0.19, 0.12)
  const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.022, 24), METAL)
  tongue.position.set(0, TOP + 0.187, -0.05)
  const lid = new THREE.Group()
  lid.add(lathe(outline.lid, METAL), tab, tongue)
  const juice = new THREE.Mesh(new THREE.CircleGeometry(0.55, 64), new THREE.MeshPhysicalMaterial({ color: blend(colour, shade, 0.55), roughness: 0.08, clearcoat: 1 }))
  juice.rotation.x = -Math.PI / 2
  juice.position.y = TOP + 0.08
  can.add(lid, juice)
  Object.assign(can.userData, { lid, body })
  const dew = new THREE.InstancedMesh(DEW, DROP, 210), place = new THREE.Object3D()
  for (let i = 0; i < 210; i++) {
    const a = Math.random() * TURN, size = 0.006 + Math.random() ** 4 * 0.026
    place.position.set(Math.sin(a) * WIDE, (Math.random() - 0.5) * TALL, Math.cos(a) * WIDE)
    place.rotation.set(0, a, 0)
    place.scale.set(size, size * (1 + Math.random() * 0.5), size * 0.5)
    place.updateMatrix()
    dew.setMatrixAt(i, place.matrix)
  }
  can.add(dew)
  return can
}
/** Frees the pictures and shapes, so switching many times doesn't use more and more memory. */
export function freeCan(can: THREE.Object3D) {
  can.traverse((part) => {
    if (part instanceof THREE.InstancedMesh) return void part.dispose()
    if (!(part instanceof THREE.Mesh)) return
    if (part.geometry !== BODY) part.geometry.dispose()
    if (part.material === METAL) return
    part.material.map?.dispose()
    part.material.dispose()
  })
}

const gloss = (color: string, extra?: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12, ...extra })
const kept: Partial<Record<Fruit, THREE.Group>> = {}
export function buildFruit(fruit: Fruit): THREE.Group {
  const old = kept[fruit]
  if (old) return old.clone()
  const g = new THREE.Group(), cut = SLICED[fruit]
  if (cut) {
    const { rind, flesh } = cut, art = picture(512, 512, (c) => slice(c, 256, 256, 256, rind, flesh))
    const face = gloss(art ? '#FFFFFF' : flesh, { map: art, roughness: 0.3 })
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.24, 64), [gloss(rind), face, face]))
  } else if (fruit === 'Cherry') {
    const skin = gloss('#C10A2C'), stalk = gloss('#5E7A1E', { clearcoat: 0 })
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.8, 40, 28), skin)
    const bend = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.7, 0), new THREE.Vector3(0.05, 1.5, 0), new THREE.Vector3(0.6, 2, 0.1))
    g.add(ball, new THREE.Mesh(new THREE.TubeGeometry(bend, 20, 0.05, 8), stalk))
  } else {
    const shape = new THREE.SphereGeometry(0.85, 48, 32), at = shape.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
      if (y < 0.55) continue
      const out = Math.hypot(x, z), star = 0.3 + Math.cos(Math.atan2(z, x) * 5) * 0.07
      at.setY(i, out < star ? y - 0.2 : y + Math.max(0, 0.07 - (out - star) * 0.5))
    }
    shape.computeVertexNormals()
    g.add(new THREE.Mesh(shape, gloss('#33439C', { roughness: 0.5, clearcoat: 0.25 })))
  }
  kept[fruit] = g
  return g.clone()
}
