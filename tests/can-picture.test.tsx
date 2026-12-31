// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import { CanPicture, packStillOf } from '../src/components/CanPicture'
import { flyToCart } from '../src/motion/fly'
import { canStill } from '../src/three/stills'

const draws = vi.fn(() => 'data:image/png;base64,AAAA')
const fake = { value: null as unknown }
vi.mock('../src/three/stage', () => ({ createStage: () => fake.value }))

test('without 3D, a plain can shape appears', async () => {
  render(<CanPicture info={SAMPLE_PRODUCTS[1]} label="Can of Very Cherry" />)
  await new Promise((done) => setTimeout(done, 60))
  const can = screen.getByRole('img', { name: 'Can of Very Cherry' })
  expect(can.querySelector('.plain-can')).toBeTruthy()
})
test('a drink is drawn once, and again after its name changes', async () => {
  vi.resetModules()
  const { canStill: still } = await import('../src/three/stills')
  const nothing = { add() {}, remove() {} }
  fake.value = { scene: nothing, camera: { position: { set() {} }, lookAt() {}, updateProjectionMatrix() {} }, renderer: { setSize() {}, render() {}, domElement: { toDataURL: draws } } }
  const lemon = SAMPLE_PRODUCTS[0]
  expect(await still(lemon)).toMatch(/^data:/)
  await still({ ...lemon })
  expect(draws).toHaveBeenCalledTimes(1)
  await still({ ...lemon, name: 'Quiet Lemon' })
  expect(draws).toHaveBeenCalledTimes(2)
  expect(canStill).toBeTypeOf('function')
})
test('with less motion, nothing flies to the cart', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  const before = document.body.children.length
  await flyToCart('data:image/png;base64,AAAA', new DOMRect(0, 0, 10, 10))
  expect(document.body.children.length).toBe(before)
  vi.unstubAllGlobals()
})
test('a pack with nothing in it yet asks for no picture', async () => {
  draws.mockClear()
  expect(await packStillOf([])).toBeNull()
  expect(draws).not.toHaveBeenCalled()
})
