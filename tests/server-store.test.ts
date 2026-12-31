import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, expect, test } from 'vitest'
import { createApp } from '../server/app'
import { openDatabase } from '../server/database'
import { createServerStore } from '../src/store/server'
import { anOrderRequest, storeContract } from './store-contract'

const open: { server: Server, close(): void }[] = []
async function start() {
  const database = openDatabase(':memory:')
  const server = createServer(createApp(database, { distDir: 'dist', host: '127.0.0.1' }))
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  open.push({ server, close: () => database.close() })
  return createServerStore(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)
}
afterEach(async () => {
  for (const { server, close } of open.splice(0)) {
    server.closeAllConnections()
    await new Promise((done) => server.close(done))
    close()
  }
})

storeContract('server and database', start)

test('the order keeps the card brand and last four digits', async () => {
  const store = await start()
  const { id } = await store.placeOrder(anOrderRequest)
  expect((await store.getOrders([id]))[0].payment).toEqual({ brand: 'Visa', last4: '4242' })
})
test('a server that has stopped is reported', async () => {
  await expect(createServerStore('http://127.0.0.1:1').listProducts())
    .rejects.toMatchObject({ code: 'unreachable', message: 'The shop can\'t reach its server.' })
})
test('forgetting an order leaves the shop\'s record alone', async () => {
  const store = await start()
  const { id } = await store.placeOrder(anOrderRequest)
  await store.forgetOrders([id])
  expect(await store.listOrders()).toHaveLength(1)
})
