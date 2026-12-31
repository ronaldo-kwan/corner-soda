import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import express, { type NextFunction, type Request, type Response } from 'express'
import { SITE_URL } from '../shared/shop'
import { ShopError, type ErrorCode, type ShopDatabase } from '../shared/types'

const STATUS: Partial<Record<ErrorCode, number>> = { invalid: 400, not_found: 404, out_of_stock: 409, conflict: 409 }
const fail = (res: Response, status: number, code: ErrorCode, message: string) => { res.status(status).json({ error: { code, message } }) }

export function createApp(database: ShopDatabase, { distDir, host }: { distDir: string, host: string }) {
  const app = express()
  app.disable('x-powered-by')

  // The admin page has no login, so these two checks stop other websites from using this server through your browser.
  app.use((req, res, next) => {
    if (host === '127.0.0.1' && !['localhost', '127.0.0.1'].includes(req.hostname)) return fail(res, 403, 'invalid', 'This address isn\'t allowed.')
    const changes = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
    if (changes && !/^application\/json\b/i.test(req.headers['content-type'] ?? '')) return fail(res, 415, 'invalid', 'Send JSON.')
    next()
  })
  app.use(express.json({ limit: '100kb' }))

  app.get('/config.js', (_req, res) => { res.set('Cache-Control', 'no-store').type('js').send('window.SHOP_MODE = "server"\n') })
  app.get('/api/products', async (_req, res) => { res.json(await database.listProducts()) })
  app.post('/api/products', async (req, res) => { res.status(201).json(await database.saveProduct(req.body)) })
  app.put('/api/products/:id', async (req, res) => { res.json(await database.saveProduct(req.body, req.params.id)) })
  app.delete('/api/products/:id', async (req, res) => {
    await database.deleteProduct(req.params.id)
    res.status(204).end()
  })
  app.get('/api/orders', async (req, res) => {
    const { ids } = req.query
    res.json(typeof ids === 'string' ? await database.getOrders(ids.split(',')) : await database.listOrders())
  })
  app.post('/api/orders', async (req, res) => { res.status(201).json(await database.placeOrder(req.body)) })
  app.patch('/api/orders/:id', async (req, res) => { res.json(await database.setOrderStatus(req.params.id, req.body?.status)) })
  app.post('/api/reset', async (_req, res) => {
    await database.reset()
    res.status(204).end()
  })
  app.use('/api', (_req, res) => fail(res, 404, 'not_found', 'There is nothing at this address.'))
  app.use(express.static(distDir))
  // Drinks added in admin have an address but no file, so they get the shop's page, which then shows the right drink.
  app.get(/^[^.]*$/, async (req, res, next) => {
    const page = await readFile(join(distDir, '404.html'), 'utf8').catch(() => null)
    if (!page) return next()
    const id = /^\/product\/([^/]+)\/?$/.exec(req.path)?.[1], known = id && (await database.listProducts()).some((p) => p.id === id)
    res.status(known ? 200 : 404).type('html').send(page.replaceAll(`="${new URL(SITE_URL).pathname}`, '="/'))
  })

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ShopError && STATUS[error.code]) return fail(res, STATUS[error.code]!, error.code, error.message)
    const status = (error as { status?: number }).status
    if (status && status >= 400 && status < 500) return fail(res, status, 'invalid', 'The server couldn\'t read that request.')
    console.error(error)
    fail(res, 500, 'unexpected', 'Something went wrong on the server.')
  })
  return app
}
