import { browserStorage } from './store'

const KEY = 'corner-soda:my-orders'
// Also kept here, so the order still shows when the browser can't save anything.
let recent: string[] = []

export function myOrderIds(): string[] {
  try {
    const saved: unknown = JSON.parse(browserStorage()?.getItem(KEY) ?? '[]')
    return [...new Set([...recent, ...(Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [])])]
  } catch {
    return recent
  }
}
export function rememberOrder(id: string): void {
  const ids = [id, ...myOrderIds()]
  recent = [id, ...recent]
  save(ids)
}
export function forgetMyOrders(ids: string[]): void {
  const left = myOrderIds().filter((id) => !ids.includes(id))
  recent = recent.filter((id) => !ids.includes(id))
  save(left)
}
function save(ids: string[]) {
  try {
    browserStorage()?.setItem(KEY, JSON.stringify(ids))
  } catch {
    // The list above still has new orders until the page closes.
  }
}
