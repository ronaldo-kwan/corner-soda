import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { fillPage, robotsText, sitemap } from '../build/pages'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import { SITE_PAGES, type PageInfo } from '../shared/seo'
import { SITE_URL } from '../shared/shop'

const template = readFileSync('index.html', 'utf8'), pages = SITE_PAGES(SAMPLE_PRODUCTS)
const page = (path: string) => pages.find((p) => p.path === path) as PageInfo
const searchable = pages.filter((p) => p.searchable)

test('every drink, the shop and the About page can be found in search, and private pages cannot', () => {
  expect(searchable.map((p) => p.path)).toEqual(['', 'about/', 'product/loud-lemon/', 'product/very-cherry/', 'product/super-lime/', 'product/deep-blue/'])
  expect(pages.filter((p) => !p.searchable).map((p) => p.path)).toEqual(['orders/', 'checkout/', 'admin/', '404.html'])
})
test('titles and descriptions are different on every page and fit in a search result', () => {
  expect(new Set(searchable.map((p) => p.title)).size).toBe(searchable.length)
  expect(new Set(searchable.map((p) => p.description)).size).toBe(searchable.length)
  for (const { title, description } of searchable) {
    expect(title.length, title).toBeLessThanOrEqual(65)
    expect(description.length, description).toBeGreaterThan(70)
    expect(description.length, description).toBeLessThanOrEqual(160)
  }
})
test('a drink page tells search engines and social apps what it is', () => {
  const html = fillPage(template, page('product/loud-lemon/'))
  expect(html).toContain('<title>Loud Lemon: lemon soft drink | Corner Soda</title>')
  expect(html).toContain(`<link rel="canonical" href="${SITE_URL}product/loud-lemon/">`)
  expect(html).toContain('<meta property="og:title" content="Loud Lemon: lemon soft drink | Corner Soda">')
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image">')
  expect(html).toContain('<h1>Loud Lemon</h1>')
  expect(html).not.toContain('noindex')
  const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)![1])
  const drink = data['@graph'].find((d: { '@type': string }) => d['@type'] === 'Product')
  expect(drink).toMatchObject({ name: 'Loud Lemon', brand: { name: 'Corner Soda' } })
  // Nothing can be bought yet, and nobody has reviewed anything, so search engines aren't told otherwise.
  expect(html).not.toMatch(/"offers"|"aggregateRating"|"review"/)
})
test('files are found from pages inside folders', () => {
  expect(fillPage(template, page('product/loud-lemon/'))).toContain('src="../../config.js"')
  expect(fillPage(template, page('about/'))).toContain('src="../config.js"')
  expect(fillPage(template, page(''))).toContain('src="./config.js"')
  // This one can be shown at any address, so it needs the full path.
  expect(fillPage(template, page('404.html'))).toContain(`src="${new URL(SITE_URL).pathname}config.js"`)
})
test('private pages ask not to be listed', () => {
  for (const path of ['orders/', 'checkout/', 'admin/', '404.html']) expect(fillPage(template, page(path))).toContain('<meta name="robots" content="noindex">')
})
test('text from a drink cannot break the page', () => {
  const html = fillPage(template, SITE_PAGES([{ ...SAMPLE_PRODUCTS[0], name: '</script><b>"Bad" $& & co' }]).find((p) => p.path.startsWith('product/'))!)
  expect(html).not.toContain('</script><b>')
  expect(html).toContain('&lt;/script&gt;&lt;b&gt;&quot;Bad&quot; $&amp; &amp; co')
})
test('the sitemap lists only the pages to be found', () => {
  const xml = sitemap(pages)
  expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(searchable.map((p) => SITE_URL + p.path))
  expect(robotsText()).toContain(`Sitemap: ${SITE_URL}sitemap.xml`)
})
