import type { Fruit } from './types'

export const SHOP_NAME = 'Corner Soda'
/** Where the shop is online, ending in /. Search engines and shared links use it, so change it if the shop moves. */
export const SITE_URL = 'https://ronaldo-kwan.github.io/corner-soda/'
export const CURRENCY = 'AUD'
/** How prices and dates are written. */
export const LOCALE = 'en-AU'
/** Shown on the About page and in the footer. */
export const SHOP_EMAIL = 'company@cornersoda.com'

/** One can of each flavour. It uses the stock of the drinks inside it. */
export const PACK = { id: 'mixed-four', name: 'The Mixed Four', priceCents: 950 }

/** `text` is the colour that is easy to read on top of `colour`. */
export const FRUIT_LOOK: Record<Fruit, { colour: string, shade: string, text: string }> = {
  Lemon: { colour: '#FFC917', shade: '#FF9E0B', text: '#151316' },
  Cherry: { colour: '#E0163D', shade: '#9C0A28', text: '#F8F1E2' },
  Lime: { colour: '#8FD014', shade: '#4FA80C', text: '#151316' },
  Blueberry: { colour: '#2A3FD6', shade: '#18248C', text: '#F8F1E2' }
}

const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY })
export const formatPrice = (cents: number) => money.format(cents / 100)
export const formatTime = (time: string) => new Date(time).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })
/** Australian labels give energy in kilojoules first. */
export const formatEnergy = (calories: number) => `${Math.round(calories * 4.184)} kJ (${calories} Cal)`

/** Turns text such as "12.50" into cents, or null when it isn't a clear price. */
export function parsePrice(text: string): number | null {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text.trim())
  return match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : null
}
