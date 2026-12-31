import { expect, test } from 'vitest'
import { formatPrice, parsePrice } from '../shared/shop'

test.each([['12', 1200], ['12.5', 1250], ['12.50', 1250], [' 0.99 ', 99], ['0', 0]])('parses %s', (text, cents) => {
  expect(parsePrice(text)).toBe(cents)
})
test.each(['', '-1', '12,50', '1.999', 'abc', '1e3'])('refuses %s', (text) => {
  expect(parsePrice(text)).toBeNull()
})
test('formats cents', () => expect(formatPrice(123450)).toBe('$1,234.50'))
