import type { ShopStore } from '../../shared/types'
import { createLocalStore } from './local'
import { createServerStore } from './server'

declare global {
  interface Window { SHOP_MODE?: string }
}
/** Some browsers throw as soon as localStorage is touched, for example when cookies are blocked. */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
export const createStore = (mode: string | undefined): ShopStore => mode === 'server' ? createServerStore('') : createLocalStore(browserStorage())
