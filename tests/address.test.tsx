// @vitest-environment happy-dom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { baseOf, modernAddress } from '../src/address'
import { renderApp } from './render-app'

test('the shop works out which folder it is in', () => {
  expect(baseOf('https://ronaldo-kwan.github.io/corner-soda/assets/index-abc.js')).toBe('/corner-soda')
  expect(baseOf('http://localhost:3000/assets/index-abc.js')).toBe('/')
})
test('old links with a # still go to the right page', () => {
  expect(modernAddress('#/product/loud-lemon', '/corner-soda')).toBe('/corner-soda/product/loud-lemon')
  expect(modernAddress('#/?flavour=Lime', '/')).toBe('/?flavour=Lime')
  expect(modernAddress('#//evil.example', '/')).toBe('/evil.example')
  expect(modernAddress('#main', '/')).toBeNull()
  expect(modernAddress('', '/')).toBeNull()
})
test('an address ending in / shows the same page', async () => {
  renderApp('/checkout/')
  expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
  // Checkout has no main menu, with or without the / at the end.
  expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
})
test('titles match the ones search engines are given', async () => {
  renderApp('/product/loud-lemon/')
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Loud Lemon.')
  expect(document.title).toBe('Loud Lemon: lemon soft drink | Corner Soda')
})
