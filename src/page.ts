import { useEffect } from 'react'
import { FRUIT_LOOK, SHOP_NAME } from '../shared/shop'
import type { Fruit } from '../shared/types'

export function useTitle(title: string) {
  useEffect(() => { document.title = title === SHOP_NAME ? title : `${title} | ${SHOP_NAME}` }, [title])
}
/** Gives the whole page a flavour's colour. */
export function useColour(fruit: Fruit = 'Cherry') {
  useEffect(() => {
    document.documentElement.style.setProperty('--c', FRUIT_LOOK[fruit].colour)
    document.documentElement.style.setProperty('--on', FRUIT_LOOK[fruit].text)
  }, [fruit])
}
