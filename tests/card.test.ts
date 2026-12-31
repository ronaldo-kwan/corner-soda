import { expect, test } from 'vitest'
import { cardBrand, cardProblems, groupCard, groupExpiry, toPayment } from '../shared/card'

const today = new Date(2026, 11, 31)
const good = { number: '4242 4242 4242 4242', expiry: '12/28', code: '123' }

test.each([
  ['4242424242424242', 'Visa'], ['4', 'Visa'], ['5555555555554444', 'Mastercard'], ['2223003122003222', 'Mastercard'],
  ['2720', 'Mastercard'], ['2721', null], ['378282246310005', null], ['', null]
])('%s is %s', (number, brand) => expect(cardBrand(number)).toBe(brand))
test('a good card has no problems', () => expect(cardProblems(good, today)).toEqual({}))
test.each<[string, Partial<typeof good>, string]>([
  ['an empty number', { number: '' }, 'number'], ['a mistyped number', { number: '4242 4242 4242 4241' }, 'number'],
  ['a short number', { number: '4242' }, 'number'], ['another kind of card', { number: '3782 822463 10005' }, 'number'],
  ['last month', { expiry: '11/26' }, 'expiry'], ['month 13', { expiry: '13/28' }, 'expiry'], ['no expiry', { expiry: '' }, 'expiry'],
  ['a short code', { code: '12' }, 'code'], ['letters in the code', { code: 'abc' }, 'code']
])('refuses %s', (_name, change, field) => {
  expect(Object.keys(cardProblems({ ...good, ...change }, today))).toEqual([field])
})
test('a card still works in the month it expires', () => expect(cardProblems({ ...good, expiry: '12/26' }, today)).toEqual({}))
test('only the brand and last four digits are kept', () => {
  expect(toPayment('5555 5555 5555 4444')).toEqual({ brand: 'Mastercard', last4: '4444' })
})
test('digits are grouped while typing', () => {
  expect(groupCard('42424242x4')).toBe('4242 4242 4')
  expect(groupExpiry('1228')).toBe('12/28')
  expect(groupExpiry('12')).toBe('12')
})
