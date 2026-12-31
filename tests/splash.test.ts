// @vitest-environment happy-dom
import * as THREE from 'three'
import { beforeEach, expect, test } from 'vitest'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import { buildCan } from '../src/three/can'
import { createPour, type Pour } from '../src/three/splash'

let scene: THREE.Scene, pour: Pour, can: THREE.Group
const actor = new THREE.Group()
beforeEach(() => {
  scene = new THREE.Scene()
  pour = createPour(scene, false)
  can = buildCan(SAMPLE_PRODUCTS[0])
  pour.start('Lemon', '#FFC917', can)
})
const fruit = () => scene.children[0].children.filter((c) => (c as THREE.Group).isGroup)
const falling = () => fruit().filter((f) => f.visible)
function dropsShown() {
  const m = new THREE.Matrix4()
  return scene.children[0].children.filter((c): c is THREE.InstancedMesh => (c as THREE.InstancedMesh).isInstancedMesh)
    .reduce((sum, mesh) => sum + Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, m)
      return m.elements[0] !== 0 || m.elements[5] !== 0
    }).filter(Boolean).length, 0)
}
const wait = (seconds: number, each = (_frame: number) => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    pour.move(1 / 60, actor)
    each(i)
  }
}

test('the can starts open', () => {
  pour.move(1 / 60, actor)
  expect(can.userData.lid.visible).toBe(false)
  expect(pour.open).toBe(1)
})
test('all seven pieces fall into the opening, evenly spaced, and only once', () => {
  const first: number[] = [], last: THREE.Vector3[] = []
  wait(6, (frame) => fruit().forEach((f, i) => {
    if (!f.visible) return
    first[i] ??= frame
    last[i] = f.position.clone()
  }))
  expect(first).toHaveLength(7)
  last.forEach((at) => expect(Math.hypot(at.x, at.z)).toBeLessThan(0.5))
  const gaps = first.slice(1).map((frame, i) => frame - first[i])
  expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1)
  expect(can.userData.lid.visible).toBe(true)
  expect(can.userData.lid.position.y).toBe(0)
  expect(pour.open).toBe(0)
  expect(Math.abs(pour.squeeze)).toBeLessThan(0.01)
  expect(falling()).toHaveLength(0)
  wait(60, () => expect(falling()).toHaveLength(0))
  expect(dropsShown()).toBe(0)
})
test('the can swells with each piece, then squashes once the lid is on', () => {
  const peaks: number[] = []
  let landed = 0, peak = 0, atLid = 0, lowest = 0, was = 0
  wait(6, () => {
    const now = falling().length
    if (now < was) {
      landed++
      peaks.push(peak)
    }
    was = now
    peak = Math.max(peak, pour.swell)
    if (pour.squeeze === 0) atLid = pour.swell
    lowest = Math.min(lowest, pour.squeeze)
  })
  peaks.push(peak)
  expect(landed).toBeGreaterThanOrEqual(6)
  peaks.slice(1).forEach((value, i) => expect(value).toBeGreaterThan(peaks[i]))
  expect(peak).toBeGreaterThan(1)
  expect(atLid).toBeGreaterThan(0.9)
  expect(atLid).toBeLessThan(1.1)
  expect(lowest).toBeLessThan(-0.2)
})
test('changing flavour halfway starts again and still ends closed', () => {
  wait(1)
  const next = buildCan(SAMPLE_PRODUCTS[1])
  pour.start('Cherry', '#E0163D', next)
  expect(falling()).toHaveLength(0)
  wait(6)
  expect(next.userData.lid.visible).toBe(true)
  expect(next.userData.lid.position.y).toBe(0)
})
test('many changes leave nothing behind', () => {
  let count = 0
  scene.traverse(() => { count++ })
  for (let i = 0; i < 20; i++) pour.start('Lemon', '#FFC917', can)
  let later = 0
  scene.traverse(() => { later++ })
  expect(later).toBe(count)
  pour.stop()
  expect(scene.children).toHaveLength(0)
})
test('with less motion the can stays closed', () => {
  const still = createPour(scene, true), closed = buildCan(SAMPLE_PRODUCTS[0])
  still.start('Lemon', '#FFC917', closed)
  still.move(1 / 60, actor)
  expect(closed.userData.lid.visible).toBe(true)
  expect(scene.children[1].visible).toBe(false)
  expect(still.open).toBe(0)
})
