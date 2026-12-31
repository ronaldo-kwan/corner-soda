import { useEffect } from 'react'
import { pageTitle } from '../shared/seo'
import { FRUIT_LOOK } from '../shared/shop'
import type { Fruit } from '../shared/types'

export function useTitle(title: string) {
  useEffect(() => { document.title = pageTitle(title) }, [title])
}
/** Gives the whole page a flavour's colour. */
export function useColour(fruit: Fruit = 'Cherry') {
  useEffect(() => {
    document.documentElement.style.setProperty('--c', FRUIT_LOOK[fruit].colour)
    document.documentElement.style.setProperty('--on', FRUIT_LOOK[fruit].text)
  }, [fruit])
}
