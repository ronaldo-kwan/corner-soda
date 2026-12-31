export const STATES = ['ACT', 'NSW', 'NT', 'QLD', 'SA', 'TAS', 'VIC', 'WA'] as const
export type Address = { street: string, suburb: string, state: string, postcode: string }

/** A message for each part that isn't right. The postcode stays text, because some start with 0. */
export function addressProblems({ street, suburb, state, postcode }: Address): Partial<Record<keyof Address, string>> {
  const bad = (text: string, limit: number) => !text.trim() || text.trim().length > limit
  return {
    ...(bad(street, 200) && { street: 'Enter a street address of 1 to 200 characters.' }),
    ...(bad(suburb, 100) && { suburb: 'Enter a suburb of 1 to 100 characters.' }),
    ...(!STATES.some((s) => s === state) && { state: 'Choose a state or territory.' }),
    ...(!/^\d{4}$/.test(postcode.trim()) && { postcode: 'Enter a 4-digit postcode.' })
  }
}
export const joinAddress = ({ street, suburb, state, postcode }: Address) => `${street.trim()}, ${suburb.trim()} ${state} ${postcode.trim()}`
