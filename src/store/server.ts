import { ShopError, type ShopStore } from '../../shared/types'

export function createServerStore(baseUrl: string): ShopStore {
  async function call(method: string, path: string, body?: unknown) {
    const lost = () => new ShopError('unreachable', 'The shop can\'t reach its server.')
    const response = await fetch(`${baseUrl}/api${path}`, {
      method, cache: 'no-store',
      headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    }).catch(() => { throw lost() })
    if (response.status === 204) return undefined
    const data = await response.json().catch(() => { throw lost() })
    if (response.ok) return data
    throw data?.error?.code ? new ShopError(data.error.code, data.error.message) : lost()
  }
  const at = (id: string) => `/${encodeURIComponent(id)}`
  return {
    listProducts: () => call('GET', '/products'),
    saveProduct: (input, id) => id === undefined ? call('POST', '/products', input) : call('PUT', `/products${at(id)}`, input),
    deleteProduct: (id) => call('DELETE', `/products${at(id)}`),
    placeOrder: (request) => call('POST', '/orders', request),
    listOrders: () => call('GET', '/orders'),
    getOrders: (ids) => call('GET', `/orders?ids=${ids.map(encodeURIComponent).join(',')}`),
    setOrderStatus: (id, status) => call('PATCH', `/orders${at(id)}`, { status }),
    // There is no login to prove whose order it is, so the browser only forgets the ID. See my-orders.ts.
    forgetOrders: async () => {},
    reset: () => call('POST', '/reset')
  }
}
