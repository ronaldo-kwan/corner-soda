// @vitest-environment happy-dom
import * as THREE from 'three'
import { expect, test } from 'vitest'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import { FRUITS } from '../shared/types'
import { buildCan, buildFruit, canOutline, freeCan, nameLines } from '../src/three/can'

test('the can is taller than it is wide, and its parts meet without gaps', () => {
  const { base, foot, side, shoulder, rim, lid } = canOutline()
  expect(lid[0][1] - base[0][1]).toBeGreaterThan(side[0][0] * 2)
  for (const [low, high] of [[base, foot], [foot, side], [side, shoulder], [shoulder, rim]]) expect(high[0]).toEqual(low.at(-1))
  expect(base[0][0]).toBe(0)
  expect(lid.at(-1)![0]).toBe(0)
  // The lid's edge touches the inside of the rim.
  const inside = rim.find(([, height]) => height <= lid[0][1] && height > shoulder[1][1])!
  expect(lid[0][0]).toBeGreaterThanOrEqual(Math.min(...rim.map(([radius]) => radius)))
  expect(inside).toBeDefined()
})
test('the swollen shape has no broken numbers and keeps the same ends', () => {
  const can = buildCan(SAMPLE_PRODUCTS[0]), { geometry } = can.userData.body as THREE.Mesh
  const plain = geometry.attributes.position, belly = geometry.morphAttributes.position![0]
  const top = Math.max(...Array.from({ length: plain.count }, (_, i) => plain.getY(i)))
  let widest = 0
  for (let i = 0; i < belly.count; i++) {
    expect(Number.isFinite(belly.getX(i) + belly.getY(i) + belly.getZ(i))).toBe(true)
    widest = Math.max(widest, Math.hypot(belly.getX(i), belly.getZ(i)))
    if (Math.abs(Math.abs(plain.getY(i)) - top) < 1e-6) expect(belly.getX(i)).toBeCloseTo(plain.getX(i))
  }
  expect(widest).toBeGreaterThan(0.72)
  freeCan(can)
})
test.each(FRUITS)('%s has a sensible size', (fruit) => {
  const size = new THREE.Box3().setFromObject(buildFruit(fruit)).getSize(new THREE.Vector3())
  expect(Math.min(size.x, size.y, size.z)).toBeGreaterThan(0.1)
  expect(Math.max(size.x, size.y, size.z)).toBeLessThan(3)
})
test.each([
  ['Loud Lemon', ['Loud', 'Lemon']], ['Lemon', ['Lemon']],
  ['A Very Long Morning', ['A Very Long', 'Morning']]
])('%s fits on the can', (name, lines) => expect(nameLines(name)).toEqual(lines))
