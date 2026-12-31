import { expect, test } from 'vitest'
import { STATES, addressProblems, joinAddress } from '../shared/address'
import { formatEnergy, formatPrice, formatTime } from '../shared/shop'

const good = { street: '1 High Street', suburb: 'Carlton', state: 'VIC', postcode: '3053' }

test('prices, dates and energy are Australian', () => {
  expect(formatPrice(250)).toBe('$2.50')
  expect(formatTime(new Date(2026, 11, 31, 16, 20).toISOString()).replace(/\s/g, ' ')).toBe('31 Dec 2026, 4:20 pm')
  expect(formatEnergy(92)).toBe('385 kJ (92 Cal)')
})
test('all eight states and territories are there', () => {
  expect([...STATES].sort()).toEqual(['ACT', 'NSW', 'NT', 'QLD', 'SA', 'TAS', 'VIC', 'WA'])
})
test('a full address is joined into one line', () => {
  expect(addressProblems(good)).toEqual({})
  expect(joinAddress({ ...good, street: ' 1 High Street ' })).toBe('1 High Street, Carlton VIC 3053')
})
test('missing or wrong parts get their own message', () => {
  expect(addressProblems({ street: '', suburb: ' ', state: '', postcode: '' })).toEqual({
    street: 'Enter a street address of 1 to 200 characters.', suburb: 'Enter a suburb of 1 to 100 characters.', state: 'Choose a state or territory.', postcode: 'Enter a 4-digit postcode.'
  })
  for (const postcode of ['305', '30533', '3o53', '90210']) expect(addressProblems({ ...good, postcode })).toEqual({ postcode: 'Enter a 4-digit postcode.' })
  expect(addressProblems({ ...good, postcode: '0800' })).toEqual({})
})
