// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { LIMIT, MINIMUM, SEEN, createLoading } from '../src/loading'

const html = readFileSync('index.html', 'utf8')
function setUp() {
  document.body.innerHTML = '<div id="loading"></div><div id="root"></div>'
  return { cover: document.getElementById('loading')!, root: document.getElementById('root')! }
}
const watch = (opened: Promise<void>) => {
  const seen = { open: false }
  void opened.then(() => { seen.open = true })
  return seen
}
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'], now: 0 }) })
afterEach(() => {
  vi.useRealTimers()
  sessionStorage.clear()
  document.body.innerHTML = ''
})

test('the page starts with the loading screen, and hides it when it cannot run', () => {
  const page = new DOMParser().parseFromString(html, 'text/html'), cover = page.getElementById('loading')!
  expect(cover.getAttribute('role')).toBe('status')
  expect(cover.textContent).toContain('Loading')
  expect(html).toMatch(/<noscript><style>#loading\{display:none\}/)
  expect(html).toContain(`sessionStorage.getItem('${SEEN}')`)
  expect(html).toContain('prefers-reduced-motion:reduce')
})
test('it stays for a short minimum, then lifts, goes away and is remembered', async () => {
  const { cover, root } = setUp(), loading = createLoading(cover, root), seen = watch(loading.opened)
  expect(root.inert).toBe(true)
  loading.ready()
  await vi.advanceTimersByTimeAsync(MINIMUM - 50)
  expect(seen.open).toBe(false)
  await vi.advanceTimersByTimeAsync(400)
  expect(seen.open).toBe(true)
  expect(cover.classList.contains('open')).toBe(true)
  expect(root.inert).toBe(false)
  expect(sessionStorage.getItem(SEEN)).toBe('1')
  await vi.advanceTimersByTimeAsync(1000)
  expect(document.getElementById('loading')).toBeNull()
})
test('it waits for the can when that takes longer than the minimum', async () => {
  const { cover, root } = setUp(), loading = createLoading(cover, root), seen = watch(loading.opened)
  await vi.advanceTimersByTimeAsync(MINIMUM + 800)
  expect(seen.open).toBe(false)
  loading.ready()
  await vi.advanceTimersByTimeAsync(400)
  expect(seen.open).toBe(true)
})
test('it never holds people up for longer than the limit', async () => {
  const { cover, root } = setUp(), loading = createLoading(cover, root), seen = watch(loading.opened)
  await vi.advanceTimersByTimeAsync(LIMIT + 400)
  expect(seen.open).toBe(true)
  loading.ready()
  await vi.advanceTimersByTimeAsync(1000)
  expect(document.getElementById('loading')).toBeNull()
})
test('without a loading screen everything starts at once', async () => {
  const loading = createLoading(null, null), seen = watch(loading.opened)
  loading.ready()
  await Promise.resolve()
  expect(seen.open).toBe(true)
})
test('it still lifts when the browser blocks saving', async () => {
  const { cover, root } = setUp(), block = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  const loading = createLoading(cover, root), seen = watch(loading.opened)
  loading.ready()
  await vi.advanceTimersByTimeAsync(MINIMUM + 400)
  block.mockRestore()
  expect(seen.open).toBe(true)
})
test.each(['/', '/about', '/nowhere'])('the shop lifts it at %s', async (path) => {
  vi.useRealTimers()
  const { cover } = setUp()
  vi.resetModules()
  const { renderApp } = await import('./render-app')
  renderApp(path)
  // Sooner than the limit, so this shows that the page itself said it was ready.
  await waitFor(() => expect(cover.classList.contains('open')).toBe(true), { timeout: LIMIT - 1000 })
})
