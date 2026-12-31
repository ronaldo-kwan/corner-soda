import { SHOP_NAME } from './shop.ts'
import type { Product } from './types'

export type PageInfo = {
  /** Added to SITE_URL. Empty for the shop itself. */
  path: string, title: string, description: string, searchable: boolean
  /** Shown when JavaScript is off, and read by simpler search engines. */
  heading: string, words: string[], drink?: Product
}
export const HOME_TITLE = `${SHOP_NAME} | Australian soft drinks with real fruit juice`
export const pageTitle = (title: string) => title === SHOP_NAME ? HOME_TITLE : `${title} | ${SHOP_NAME}`
export const drinkTitle = ({ name, fruit }: Pick<Product, 'name' | 'fruit'>) => `${name}: ${fruit.toLowerCase()} soft drink`
export const ABOUT_TITLE = 'About our Australian soft drinks'

/** Every page that gets its own file, so that search engines can list it. */
export function SITE_PAGES(products: Product[]): PageInfo[] {
  const hidden = (path: string, title: string): PageInfo => ({ path, title: pageTitle(title), description: '', searchable: false, heading: title, words: [] })
  return [
    {
      path: '', title: HOME_TITLE, searchable: true, heading: 'Australian soft drinks with real fruit juice',
      description: 'Fizzy Australian soft drinks made with real fruit juice. Pick lemon, cherry, lime or blueberry, or try all four in one mixed pack.',
      words: products.map((p) => `${p.name}: ${p.description}`)
    },
    {
      path: 'about/', title: pageTitle(ABOUT_TITLE), searchable: true, heading: `About ${SHOP_NAME}`,
      description: `${SHOP_NAME} is an Australian soft drink shop. Meet the drinks, see how much real fruit juice is in every can, and get in touch.`,
      words: [`${SHOP_NAME} makes one kind of thing: soft drinks with real fruit juice and loud flavours.`]
    },
    ...products.map((drink): PageInfo => ({
      path: `product/${drink.id}/`, title: pageTitle(drinkTitle(drink)), searchable: true, heading: drink.name, drink,
      description: `${drink.description} ${drink.name} is a sparkling ${drink.fruit.toLowerCase()} soft drink with ${drink.juice}% real fruit juice, in a 330 ml can.`,
      words: [drink.description, `Real juice: ${drink.juice}%. Fizz: ${drink.fizz.toLowerCase()}.`, `Ingredients: ${drink.ingredients}.`]
    })),
    hidden('orders/', 'Your orders'), hidden('checkout/', 'Checkout'), hidden('admin/', 'Admin'), hidden('404.html', 'Page not found')
  ]
}
