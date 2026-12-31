// @vitest-environment happy-dom
import { screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { baseOf, keepIcon, modernAddress } from '../src/address'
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
  await waitFor(() => expect(document.title).toBe('Loud Lemon: lemon soft drink | Corner Soda'))
})
test('the tab icon is still found after moving to another page', () => {
  const start = location.href
  document.head.innerHTML = '<link rel="icon" href="./icon.svg">'
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!
  history.replaceState(null, '', '/corner-soda/')
  const right = new URL('/corner-soda/icon.svg', location.href).href
  keepIcon()
  for (const page of ['/corner-soda', '/corner-soda/product/loud-lemon', '/corner-soda/orders']) {
    history.pushState(null, '', page)
    expect(new URL(icon.getAttribute('href')!, location.href).href).toBe(right)
  }
  document.head.innerHTML = ''
  history.replaceState(null, '', start)
})
