import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { roomFor } from '../shared/rules'
import type { Quantity } from '../shared/types'
import { useShop } from './shop-context'
import { browserStorage } from './store'

export const CART_KEY = 'corner-soda:cart'
type Cart = {
  lines: Quantity[], count: number
  add(productId: string): boolean, setQuantity(productId: string, quantity: number): void
  remove(productId: string): void, clear(): void
  open: boolean, setOpen(open: boolean): void
  /** Read aloud by screen readers. */
  said: string, say(text: string): void
}
const CartContext = createContext<Cart | null>(null)

function read(): Quantity[] {
  try {
    const lines: unknown = JSON.parse(browserStorage()?.getItem(CART_KEY) ?? '[]')
    const good = Array.isArray(lines) && lines.every((line) => typeof line?.productId === 'string' && Number.isInteger(line.quantity) && line.quantity > 0)
    return good ? lines.map(({ productId, quantity }) => ({ productId, quantity })) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { products } = useShop()
  const [lines, setLines] = useState(read)
  const [open, setOpen] = useState(false)
  const [said, setSaid] = useState('')
  // The latest lines, so two quick clicks don't both start from the same old cart.
  const latest = useRef(lines)
  const change = useCallback((next: Quantity[]) => {
    latest.current = next
    setLines(next)
    try {
      browserStorage()?.setItem(CART_KEY, JSON.stringify(next))
    } catch {
      // The cart still works until the page closes.
    }
  }, [])
  useEffect(() => {
    const listen = (e: StorageEvent) => {
      if (e.key !== CART_KEY && e.key !== null) return
      latest.current = read()
      setLines(latest.current)
    }
    window.addEventListener('storage', listen)
    return () => window.removeEventListener('storage', listen)
  }, [])

  const value = useMemo<Cart>(() => ({
    lines, count: lines.reduce((sum, line) => sum + line.quantity, 0),
    add(productId) {
      const now = latest.current, line = now.find((l) => l.productId === productId)
      if (roomFor(products, now, productId) <= (line?.quantity ?? 0)) return false
      change(line ? now.map((l) => l === line ? { ...l, quantity: l.quantity + 1 } : l) : [...now, { productId, quantity: 1 }])
      return true
    },
    setQuantity(productId, quantity) {
      if (quantity > 0) change(latest.current.map((l) => l.productId === productId ? { ...l, quantity } : l))
      else change(latest.current.filter((l) => l.productId !== productId))
    },
    remove: (productId) => change(latest.current.filter((l) => l.productId !== productId)),
    clear: () => change([]),
    open, setOpen, said, say: setSaid
  }), [lines, products, open, said, change])
  return <CartContext value={value}>{children}</CartContext>
}
export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart needs a CartProvider')
  return cart
}
