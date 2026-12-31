import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { createApp } from '../server/app'
import { openDatabase } from '../server/database'
import { SITE_URL } from '../shared/shop'

let folder: string, database: ReturnType<typeof openDatabase>, app: ReturnType<typeof createApp>
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'shop-'))
  database = openDatabase(':memory:')
  app = createApp(database, { distDir: folder, host: '127.0.0.1' })
})
afterEach(() => {
  database.close()
  rmSync(folder, { recursive: true })
})

test('config.js says server', async () => {
  const res = await request(app).get('/config.js')
  expect(res.text).toContain('window.SHOP_MODE = "server"')
  expect(res.headers['cache-control']).toBe('no-store')
})
test('broken JSON gets a clear 400', async () => {
  const res = await request(app).post('/api/orders').set('Content-Type', 'application/json').send('{oops')
  expect(res.status).toBe(400)
  expect(res.body.error.code).toBe('invalid')
})
test('a request another website could send is refused', async () => {
  expect((await request(app).post('/api/reset')).status).toBe(415)
  expect((await request(app).post('/api/reset').type('text/plain').send('x')).status).toBe(415)
  expect((await request(app).delete('/api/products/loud-lemon')).status).toBe(415)
})
test('an unknown host name is refused', async () => {
  expect((await request(app).get('/api/orders').set('Host', 'evil.example')).status).toBe(403)
})
test('unknown API routes return JSON', async () => {
  const res = await request(app).get('/api/nope')
  expect(res.status).toBe(404)
  expect(res.body.error.code).toBe('not_found')
})
test('a surprise error hides its details', async () => {
  const broken = createApp({ ...database, listProducts: async () => { throw new Error('secret path') } }, { distDir: folder, host: '127.0.0.1' })
  const res = await request(broken).get('/api/products')
  expect(res.status).toBe(500)
  expect(res.body.error.message).toBe('Something went wrong on the server.')
})
test('data survives a restart', async () => {
  const file = join(folder, 'deep', 'shop.db')
  const first = openDatabase(file)
  await first.deleteProduct('loud-lemon')
  first.close()
  const second = openDatabase(file)
  expect(await second.listProducts()).toHaveLength(3)
  second.close()
})

test('a page address without a file still opens the shop', async () => {
  writeFileSync(join(folder, '404.html'), `<script src="${new URL(SITE_URL).pathname}assets/a.js"></script>`)
  const known = await request(app).get('/product/loud-lemon').set('Accept', 'text/html'), lost = await request(app).get('/nowhere').set('Accept', 'text/html')
  expect(known.status).toBe(200)
  expect(known.text).toContain('src="/assets/a.js"')
  expect(lost.status).toBe(404)
  expect(lost.text).toContain('src="/assets/a.js"')
  expect((await request(app).get('/assets/missing.js')).text).not.toContain('<script')
})
