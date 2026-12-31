import { beforeEach, expect, test } from 'vitest'
import { DATA_KEY, createLocalStore } from '../src/store/local'
import { anOrderRequest, storeContract } from './store-contract'

function memory(): Storage {
  const data = new Map<string, string>()
  return {
    get length() { return data.size },
    clear: () => data.clear(), key: (i) => [...data.keys()][i] ?? null,
    getItem: (key) => data.get(key) ?? null, removeItem: (key) => { data.delete(key) },
    setItem: (key, value) => { data.set(key, value) }
  }
}
let storage: Storage
beforeEach(() => { storage = memory() })

storeContract('local storage', async () => createLocalStore(memory()))

test('nothing about the card is saved', async () => {
  const order = await createLocalStore(storage).placeOrder(anOrderRequest)
  expect(order.payment).toBeNull()
  expect(storage.getItem(DATA_KEY)).not.toMatch(/4242|Visa/)
})
test('two tabs see each other’s changes', async () => {
  const a = createLocalStore(storage), b = createLocalStore(storage)
  await a.deleteProduct('loud-lemon')
  expect((await b.listProducts()).some((p) => p.id === 'loud-lemon')).toBe(false)
})
test.each(['{oops', '[]', '{"version":1,"products":"no","orders":[]}', '{"version":1,"products":[],"orders":[{"id":"x"}]}'])('damaged data %s can be reset', async (text) => {
  storage.setItem(DATA_KEY, text)
  const store = createLocalStore(storage)
  await expect(store.listProducts()).rejects.toMatchObject({ code: 'storage_damaged' })
  await store.reset()
  expect(await store.listProducts()).toHaveLength(4)
})
test('blocked storage still shows products but refuses changes', async () => {
  const store = createLocalStore(null)
  expect(await store.listProducts()).toHaveLength(4)
  await expect(store.placeOrder(anOrderRequest)).rejects.toMatchObject({ code: 'storage_unavailable' })
})
test('full storage refuses the order and keeps the old data', async () => {
  storage.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
  const store = createLocalStore(storage)
  await expect(store.placeOrder(anOrderRequest)).rejects.toMatchObject({ code: 'storage_unavailable' })
  expect((await store.listProducts())[0].stock).toBe(48)
})
