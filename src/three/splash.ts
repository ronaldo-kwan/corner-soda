import * as THREE from 'three'
import type { Fruit } from '../../shared/types'
import { buildFruit } from './can'

export type Pour = {
  readonly open: number, readonly hit: number, readonly swell: number, readonly squeeze: number
  start(fruit: Fruit, colour: string, can: THREE.Group): void
  move(step: number, actor: THREE.Object3D | undefined): void
  stop(): void
}

// The fruit is poured once for each can: pieces fall into the open top, then the lid closes.
// SPEED changes the pace of the whole pour, from the first piece of fruit to the last bounce.
const SPEED = 1.3, COUNT = 7, MOUTH = 1.02, GRAVITY = 9, FIRST = 0.75, GAP = 0.19, LAST = FIRST + GAP * (COUNT - 1), HEAVY = 1.35
const HEIGHT = 2.3, FALL = Math.sqrt(2 * HEIGHT / GRAVITY), CLOSE = LAST + FALL / Math.sqrt(HEAVY) + 0.34, SHUT = CLOSE + 0.14, END = SHUT + 1.1
const UP = new THREE.Vector3(0, 1, 0)
const between = (low: number, high: number) => low + Math.random() * (high - low)
const dummy = new THREE.Object3D(), way = new THREE.Vector3()

function crownShape() {
  const around = 180, up = 18, points: number[] = [], faces: number[] = []
  for (let j = 0; j <= up; j++) {
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, k = j / up, spike = 0.12 + 0.5 * (0.5 + 0.5 * Math.cos(a * 11)) ** 2.2 + 0.2 * (0.5 + 0.5 * Math.sin(a * 4 + 1))
      const wide = 0.56 + 0.4 * k ** 2.4 * (0.6 + spike * 0.5)
      points.push(Math.cos(a) * wide, k * (0.38 + 0.72 * spike), Math.sin(a) * wide)
      if (i === around || j === up) continue
      const at = j * (around + 1) + i
      faces.push(at, at + around + 1, at + 1, at + 1, at + around + 1, at + around + 2)
    }
  }
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return shape
}

// A fixed set of small balls that are reused, so nothing is created while the page runs.
function pool(scene: THREE.Object3D, count: number, material: THREE.Material) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), material, count)
  mesh.frustumCulled = false
  const items = Array.from({ length: count }, () => ({ at: new THREE.Vector3(), velocity: new THREE.Vector3(), size: 0, age: 1, life: 0 }))
  const colour = new THREE.Color()
  for (let i = 0; i < count; i++) mesh.setColorAt(i, colour)
  scene.add(mesh)
  let next = 0
  return {
    mesh, items,
    add(at: THREE.Vector3, velocity: THREE.Vector3, size: number, life: number, tint: THREE.ColorRepresentation) {
      const item = items[next]
      item.at.copy(at)
      item.velocity.copy(velocity)
      Object.assign(item, { size, life, age: 0 })
      mesh.setColorAt(next, colour.set(tint))
      mesh.instanceColor!.needsUpdate = true
      next = (next + 1) % count
    }
  }
}

export function createPour(scene: THREE.Scene, calm: boolean): Pour {
  const group = new THREE.Group()
  group.visible = !calm
  scene.add(group)
  const juice = pool(group, 260, new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 }))
  const foam = pool(group, 130, new THREE.MeshPhysicalMaterial({ roughness: 0.1, transparent: true, opacity: 0.72, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false }))
  const CROWN = crownShape()
  let clock = END, lid: THREE.Object3D | null = null, tint: THREE.ColorRepresentation = '#FFFFFF', pale: THREE.ColorRepresentation = tint, hit = 0, shut = true, full = 0, swell = 0, push = 0
  const pieces = Array.from({ length: COUNT }, (_, i) => {
    const mesh = new THREE.Group()
    const crown = new THREE.Mesh(CROWN, new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, transparent: true, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.2 }))
    mesh.visible = crown.visible = false
    group.add(mesh, crown)
    const last = i === COUNT - 1
    return { mesh, crown, last, start: last ? LAST : FIRST + i * GAP, x: 0, z: 0, spin: new THREE.Vector3(), size: 0.2, landed: true, age: 9 }
  })
  function splash(f: (typeof pieces)[number]) {
    const power = f.last ? 1.5 : 0.95, at = new THREE.Vector3(f.x, MOUTH + 0.05, f.z)
    for (let i = 0; i < (f.last ? 70 : 20); i++) {
      const a = Math.random() * Math.PI * 2, out = between(0.15, 0.95) * power
      way.set(Math.cos(a) * out, between(1.6, 3.7) * power, Math.sin(a) * out)
      juice.add(at, way, between(0.014, f.last ? 0.062 : 0.046), 1.6, tint)
    }
    for (let i = 0; i < (f.last ? 34 : 9); i++) {
      const a = Math.random() * Math.PI * 2, out = between(0.1, 0.8) * power
      way.set(Math.cos(a) * out, between(0.4, 1.5) * power, Math.sin(a) * out)
      foam.add(at, way, between(0.02, 0.075), between(0.5, 1.3), pale)
    }
    f.crown.position.set(f.last ? 0 : f.x * 0.6, MOUTH, f.last ? 0 : f.z * 0.6)
    f.crown.rotation.y = Math.random() * 6
    f.crown.material.color.set(tint)
    f.age = 0
    f.landed = true
    f.mesh.visible = false
    hit = f.last ? 1 : 0.45
    full = f.last ? 1 : full + 0.68 / (COUNT - 1)
    push += f.last ? 3 : 1
  }
  return {
    // How far the can is into its pouring pose: 1 while it is being filled, 0 when finished.
    get open() { return 1 - (1 - (1 - Math.min(1, Math.max(0, (clock - SHUT) / (END - SHUT)))) ** 3) },
    get hit() { return hit },
    // How swollen the can is: it grows with each piece of fruit, up to 1.
    get swell() { return swell },
    // The squeeze after the lid lands: below 0 is squashed, above 0 is stretched.
    get squeeze() { return clock < SHUT ? 0 : -0.52 * Math.exp(-4.6 * (clock - SHUT)) * Math.sin(12 * (clock - SHUT)) },
    start(fruit, colour, can) {
      if (calm) return
      clock = hit = full = swell = push = 0
      shut = false
      tint = colour
      pale = new THREE.Color(colour).lerp(new THREE.Color('#FFFFFF'), 0.55)
      const top: THREE.Object3D = can.userData.lid
      lid = top
      top.visible = false
      for (const pool of [juice, foam]) for (const item of pool.items) item.age = item.life
      for (const f of pieces) {
        f.mesh.clear()
        f.mesh.add(buildFruit(fruit))
        f.mesh.visible = f.crown.visible = f.landed = false
        f.age = 9
        f.size = f.last ? 0.33 : between(0.17, 0.24)
        f.x = f.last ? 0 : between(-0.2, 0.2)
        f.z = f.last ? 0 : between(-0.2, 0.2)
        f.mesh.scale.setScalar(f.size)
        f.mesh.rotation.set(between(0, 6), between(0, 6), between(0, 6))
        f.spin.set(between(-5, 5), between(-4, 4), between(-5, 5))
      }
    },
    move(step, actor) {
      if (calm || !actor) return
      group.position.copy(actor.position)
      group.quaternion.copy(actor.quaternion)
      group.scale.copy(actor.scale)
      step *= SPEED
      clock += step
      hit *= Math.exp(-step * 9)
      // A springy balloon: it shoots past its new size, then settles.
      push += ((full - swell) * 300 - push * 17) * step
      swell += push * step
      for (const f of pieces) {
        const t = clock - f.start
        if (!f.landed && t > 0) {
          const y = MOUTH + HEIGHT - GRAVITY * (f.last ? HEAVY : 1) * t * t / 2
          f.mesh.visible = true
          f.mesh.position.set(f.x * Math.min(1, 1.6 - t / FALL * 0.6), y, f.z)
          f.mesh.rotation.x += f.spin.x * step
          f.mesh.rotation.y += f.spin.y * step
          f.mesh.rotation.z += f.spin.z * step
          if (y < MOUTH - f.size * 0.4) splash(f)
        }
        f.age += step
        const k = f.age / (f.last ? 0.46 : 0.42), wide = f.last ? 0.86 : 0.5
        f.crown.visible = k < 1
        if (k < 1) {
          const grow = 1 - (1 - k) ** 3
          f.crown.scale.set(wide * (0.75 + grow * 0.45), Math.max(0.001, wide * 1.5 * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.88))), wide * (0.75 + grow * 0.45))
          f.crown.material.opacity = 0.8 * (1 - k * k)
        }
      }
      if (lid && !shut && clock > CLOSE) {
        const k = Math.min(1, (clock - CLOSE) / (SHUT - CLOSE))
        lid.visible = true
        lid.position.y = 1.5 * (1 - k * k)
        lid.rotation.y = (1 - k) * 5
        lid.rotation.x = (1 - k) * 0.7
        if (k === 1) shut = true
      }
      for (const { mesh, items } of [juice, foam]) {
        items.forEach((b, i) => {
          b.age += step
          let size = b.age < b.life ? b.size : 0, long = 1
          dummy.quaternion.identity()
          if (size && mesh === juice.mesh) {
            b.velocity.y -= GRAVITY * 0.85 * step
            const speed = b.velocity.length()
            long = 1 + speed * 0.24
            dummy.quaternion.setFromUnitVectors(UP, way.copy(b.velocity).divideScalar(speed || 1))
            size *= Math.min(1, (b.life - b.age) * 4)
            // Drops that come back down over the opening fall into the drink.
            if (b.velocity.y < 0 && b.at.y < MOUTH && Math.hypot(b.at.x, b.at.z) < 0.55) b.age = b.life
          } else if (size) {
            b.velocity.multiplyScalar(Math.exp(-step * 1.6))
            b.velocity.y += step * 0.75
            const end = b.life - b.age
            size *= Math.min(1, b.age * 9) * (end < 0.12 ? 1 + (0.12 - end) * 5 : 1)
          }
          b.at.addScaledVector(b.velocity, size ? step : 0)
          dummy.position.copy(b.at)
          dummy.scale.set(size, size * long, size)
          dummy.updateMatrix()
          mesh.setMatrixAt(i, dummy.matrix)
        })
        mesh.instanceMatrix.needsUpdate = true
      }
    },
    stop() {
      scene.remove(group)
      for (const { mesh } of [juice, foam]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
        mesh.dispose()
      }
      for (const { crown } of pieces) crown.material.dispose()
      CROWN.dispose()
    }
  }
}
