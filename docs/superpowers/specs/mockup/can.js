import * as THREE from 'three'

const CREAM = '#F8F1E2', INK = '#151316', TURN = Math.PI * 2
const LABEL_W = 3072, LABEL_H = 1376
const blend = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()

function picture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
function disc(c, x, y, r, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, TURN)
  c.fill()
}
function write(c, text, x, y, size, room, weight = 900, gap = -0.05) {
  c.letterSpacing = `${size * gap}px`
  c.font = `${weight} ${size}px "Inter Tight"`
  const fit = Math.min(1, room / c.measureText(text).width)
  c.letterSpacing = `${size * fit * gap}px`
  c.font = `${weight} ${size * fit}px "Inter Tight"`
  c.fillText(text, x, y)
}
function slice(c, x, y, r, rind, flesh) {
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
const FRUIT = {
  Lemon: { rind: '#FFB400', flesh: '#FFE168' },
  Lime: { rind: '#3E9A0A', flesh: '#C5EC5C' }
}
function badge(c, fruit, x, y, r) {
  if (FRUIT[fruit]) return slice(c, x, y, r, FRUIT[fruit].rind, FRUIT[fruit].flesh)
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
const label = (p) => picture(LABEL_W, LABEL_H, (c) => {
  const ink = p.darkText ? INK : CREAM, deep = blend(p.colour, p.darkText ? p.shade : INK, p.darkText ? 0.75 : 0.25)
  c.fillStyle = p.colour
  c.fillRect(0, 0, LABEL_W, LABEL_H)
  c.fillStyle = deep
  c.beginPath()
  c.moveTo(0, LABEL_H)
  for (let x = 0; x <= LABEL_W; x += 16) c.lineTo(x, 800 + Math.sin(x / LABEL_W * TURN * 3) * 74 + Math.sin(x / LABEL_W * TURN * 2 + 1) * 40)
  c.lineTo(LABEL_W, LABEL_H)
  c.fill()
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 90; i++) disc(c, random() * LABEL_W, 250 + random() * 1000, 5 + random() ** 3 * 34, blend(p.colour, '#FFFFFF', 0.32))
  c.textAlign = 'center'
  const [first, second = ''] = p.name.toUpperCase().split(' ')
  const middle = LABEL_W / 2
  badge(c, p.fruit, middle, 420, 250)
  c.fillStyle = ink
  write(c, 'Corner Soda', middle, 122, 74, 700, 800, -0.03)
  write(c, first, middle, 900, 262, 790)
  write(c, second, middle, 1118, 262, 790)
  write(c, 'Sparkling soft drink, 330 ml', middle, 1262, 56, 900, 700, -0.01)
  for (const x of [0, LABEL_W]) {
    write(c, 'Corner Soda', x, 122, 74, 700, 800, -0.03)
    p.notes.forEach((note, i) => write(c, note.toUpperCase(), x, 470 + i * 210, 214, 790))
    write(c, `${p.juice}% real juice`, x, 1100, 74, 800, 700, -0.02)
  }
})

const lathe = (points, material) => new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 96), material)
const METAL = new THREE.MeshStandardMaterial({ color: '#DDE1E6', metalness: 1, roughness: 0.24, envMapIntensity: 1.7, side: THREE.DoubleSide })
const DROP = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.04, transparent: true, opacity: 0.42, clearcoat: 1, envMapIntensity: 1.8 })
const TALL = 1.85, WIDE = 0.66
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

export function buildCan(p) {
  const can = new THREE.Group()
  const paint = { metalness: p.darkText ? 0.12 : 0.3, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: p.darkText ? 0.85 : 1.15 }
  const body = new THREE.Mesh(BODY, new THREE.MeshPhysicalMaterial({ map: label(p), ...paint }))
  body.rotation.y = Math.PI
  const plain = new THREE.MeshPhysicalMaterial({ color: p.colour, ...paint })
  const base = new THREE.MeshPhysicalMaterial({ color: blend(p.colour, p.darkText ? p.shade : INK, p.darkText ? 0.75 : 0.25), ...paint })
  const top = TALL / 2, low = -TALL / 2
  can.add(body)
  can.add(lathe([[WIDE, top], [0.655, top + 0.035], [0.63, top + 0.09], [0.565, top + 0.19]], plain))
  can.add(lathe([[0.565, top + 0.19], [0.572, top + 0.2], [0.59, top + 0.215], [0.592, top + 0.24], [0.575, top + 0.25], [0.55, top + 0.242], [0.535, top + 0.17], [0.53, top + 0.04]], METAL))
  can.add(lathe([[WIDE, low], [0.65, low - 0.04], [0.61, low - 0.1]], base))
  can.add(lathe([[0.61, low - 0.1], [0.54, low - 0.17], [0.5, low - 0.19], [0.46, low - 0.17], [0.3, low - 0.08], [0, low - 0.05]], METAL))
  const tab = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 12, 32), METAL)
  tab.rotation.x = Math.PI / 2
  tab.scale.set(1, 1.35, 0.7)
  tab.position.set(0, top + 0.19, 0.12)
  const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.022, 24), METAL)
  tongue.position.set(0, top + 0.187, -0.05)
  const lid = new THREE.Group()
  lid.add(lathe([[0.54, top + 0.175], [0.5, top + 0.16], [0, top + 0.165]], METAL), tab, tongue)
  const juice = new THREE.Mesh(new THREE.CircleGeometry(0.55, 64), new THREE.MeshPhysicalMaterial({ color: blend(p.colour, p.shade, 0.55), roughness: 0.08, clearcoat: 1 }))
  juice.rotation.x = -Math.PI / 2
  juice.position.y = top + 0.08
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
export function freeCan(can) {
  can.traverse((part) => {
    if (part.isInstancedMesh) return part.dispose()
    if (!part.isMesh) return
    if (part.geometry !== BODY) part.geometry.dispose()
    if (part.material === METAL) return
    part.material.map?.dispose()
    part.material.dispose()
  })
}

const gloss = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12, ...extra })
const kept = {}
export function buildFruit(fruit) {
  if (!kept[fruit]) {
    const g = new THREE.Group()
    if (FRUIT[fruit]) {
      const { rind, flesh } = FRUIT[fruit]
      const face = gloss('#FFFFFF', { map: picture(512, 512, (c) => slice(c, 256, 256, 256, rind, flesh)), roughness: 0.3 })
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
  }
  return kept[fruit].clone()
}
