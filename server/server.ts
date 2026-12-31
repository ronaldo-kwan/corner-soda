import { fileURLToPath } from 'node:url'
import { SHOP_NAME } from '../shared/shop'
import { createApp } from './app'
import { openDatabase } from './database'

const port = Number(process.env.PORT ?? 3000), host = process.env.HOST ?? '127.0.0.1'
const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))
const database = openDatabase(process.env.SHOP_DB ?? root('data/shop.db'))

const server = createApp(database, { distDir: root('dist'), host }).listen(port, host, (error?: Error) => {
  if (!error) console.log(`${SHOP_NAME} is running at http://localhost:${port}`)
})
server.on('error', (error: NodeJS.ErrnoException) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Try: PORT=${port + 1} npm start` : error.message)
  process.exit(1)
})
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    database.close()
    process.exit(0)
  })
}
