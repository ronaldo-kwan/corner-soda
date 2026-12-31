// @vitest-environment happy-dom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { SHOP_EMAIL } from '../shared/shop'
import { glideTo } from '../src/motion/glide'
import { createLocalStore } from '../src/store/local'
import { renderApp } from './render-app'

vi.mock('../src/motion/glide', async (original) => ({ ...await original<typeof import('../src/motion/glide')>(), glideTo: vi.fn() }))
beforeEach(() => { vi.mocked(glideTo).mockClear() })

test.each(['banner', 'contentinfo'])('the shop name in the %s goes back to the top of the shop page', async (place) => {
  renderApp('/')
  await screen.findByRole('region', { name: 'Our drinks' })
  await userEvent.click(within(screen.getByRole(place)).getByRole('link', { name: 'Corner Soda' }))
  await waitFor(() => expect(glideTo).toHaveBeenCalledWith(0))
})
test('the about page has the email address and numbers taken from the drinks', async () => {
  renderApp('/about')
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Proudly Aussie big fizz.')
  const main = within(screen.getByRole('main'))
  expect(main.getByRole('link', { name: SHOP_EMAIL }).getAttribute('href')).toBe(`mailto:${SHOP_EMAIL}`)
  expect(document.querySelector('a[href^="tel:"]')).toBeNull()
  expect(main.getByText('4')).toBeTruthy()
  expect(main.getByText('14%')).toBeTruthy()
  expect(main.getByText('330')).toBeTruthy()
})
test('the header and the footer both link to the about page', async () => {
  renderApp('/')
  await screen.findByRole('region', { name: 'Our drinks' })
  for (const place of ['banner', 'contentinfo']) expect(within(screen.getByRole(place)).getByRole('link', { name: 'About' }).getAttribute('href')).toBe('/about')
  await userEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'About' }))
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Proudly Aussie big fizz.')
})
test('with no drinks, the about page leaves the numbers out', async () => {
  const store = createLocalStore(localStorage)
  for (const { id } of await store.listProducts()) await store.deleteProduct(id)
  renderApp('/about', store)
  await screen.findByRole('heading', { level: 1 })
  expect(document.body.textContent).not.toContain('NaN')
})
