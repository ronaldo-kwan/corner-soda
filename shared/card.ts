import type { CardBrand, Payment } from './types'

// A pretend payment form. It checks that a card looks right, and nothing is charged.
export type Card = { number: string, expiry: string, code: string }
export const TEST_CARDS: Record<CardBrand, string> = { Visa: '4242 4242 4242 4242', Mastercard: '5555 5555 5555 4444' }

const digits = (text: string) => text.replace(/\D/g, '')

export function cardBrand(number: string): CardBrand | null {
  const d = digits(number)
  if (d.startsWith('4')) return 'Visa'
  const start = Number(d.slice(0, 4))
  return /^5[1-5]/.test(d) || (d.length >= 4 && start >= 2221 && start <= 2720) ? 'Mastercard' : null
}
/** The check digit rule that catches mistyped card numbers. */
function addsUp(d: string): boolean {
  const sum = [...d].reverse().reduce((total, digit, i) => {
    const n = Number(digit) * (i % 2 ? 2 : 1)
    return total + (n > 9 ? n - 9 : n)
  }, 0)
  return sum % 10 === 0
}
export function cardProblems(card: Card, today = new Date()): Partial<Record<keyof Card, string>> {
  const problems: Partial<Record<keyof Card, string>> = {}
  const d = digits(card.number), brand = cardBrand(d)
  if (!d) problems.number = 'Enter a card number.'
  else if (!brand) problems.number = 'Use a Visa or Mastercard number.'
  else if (!(brand === 'Visa' ? [13, 16, 19] : [16]).includes(d.length) || !addsUp(d)) problems.number = 'Check the card number. A digit looks wrong or missing.'
  const [, month, year] = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(card.expiry.trim()) ?? []
  if (!month) problems.expiry = 'Enter the expiry date as MM/YY.'
  else if (new Date(2000 + Number(year), Number(month), 1) <= today) problems.expiry = 'This card has expired.'
  if (!/^\d{3}$/.test(card.code.trim())) problems.code = 'Enter the 3 digits on the back of the card.'
  return problems
}
export const toPayment = (number: string): Payment => ({ brand: cardBrand(number) ?? 'Visa', last4: digits(number).slice(-4) })
export const groupCard = (text: string) => digits(text).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ')
export const groupExpiry = (text: string) => digits(text).slice(0, 4).replace(/^(\d{2})(?=\d)/, '$1/')
