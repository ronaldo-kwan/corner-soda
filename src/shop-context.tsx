import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ShopError, type Product, type ShopStore } from '../shared/types'

type Shop = {
  store: ShopStore, products: Product[], state: 'loading' | 'ready' | 'failed'
  error: ShopError | null, reload(): Promise<void>
}
const ShopContext = createContext<Shop | null>(null)
export const toShopError = (error: unknown) => error instanceof ShopError ? error : new ShopError('unexpected', 'Something went wrong. Please try again.')

export function ShopProvider({ store, children }: { store: ShopStore, children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [state, setState] = useState<Shop['state']>('loading')
  const [error, setError] = useState<ShopError | null>(null)
  const reload = useCallback(async () => {
    try {
      setProducts(await store.listProducts())
      setState('ready')
      setError(null)
    } catch (e) {
      setError(toShopError(e))
      // Once the shop has loaded, a failed refresh keeps the page, so nothing someone typed is lost.
      setState((now) => now === 'ready' ? now : 'failed')
    }
  }, [store])
  useEffect(() => { void reload() }, [reload])
  const value = useMemo(() => ({ store, products, state, error, reload }), [store, products, state, error, reload])
  return <ShopContext value={value}>{children}</ShopContext>
}
export function useShop() {
  const shop = useContext(ShopContext)
  if (!shop) throw new Error('useShop needs a ShopProvider')
  return shop
}
