import { expect, test } from 'vitest'
import { along, bounce, ribbonPaths } from '../src/motion/path'

test('the can stops at each panel', () => expect([0, 1, 2].map((s) => along([5, -3, 8], s))).toEqual([5, -3, 8]))
test('the bounce overshoots, then settles', () => {
  expect(Math.max(...Array.from({ length: 50 }, (_, i) => bounce(i / 49)))).toBeGreaterThan(1.05)
  expect(bounce(0)).toBeCloseTo(0)
  expect(bounce(1)).toBeCloseTo(1)
})
test('ribbons are always drawable', () => {
  for (const s of [0, 0.7, 2]) ribbonPaths(12.3, s).forEach((path) => expect(path).not.toMatch(/NaN|undefined/))
})
