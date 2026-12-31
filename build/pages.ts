import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'
import { SAMPLE_PRODUCTS } from '../shared/sample-products.ts'
import { SITE_PAGES, type PageInfo } from '../shared/seo.ts'
import { LOCALE, SHOP_EMAIL, SHOP_NAME, SITE_URL } from '../shared/shop.ts'

const safe = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const picture = ({ drink }: PageInfo) => `${SITE_URL}images/${drink && existsSync(`public/images/${drink.id}.jpg`) ? drink.id : 'very-cherry'}.jpg`

/** The facts search engines read. Prices are left out until the shop can really take an order. */
function facts(page: PageInfo) {
  const maker = { '@type': 'Organization', '@id': `${SITE_URL}#maker`, name: SHOP_NAME, url: SITE_URL, email: SHOP_EMAIL, logo: `${SITE_URL}icon.svg`, areaServed: 'AU' }
  const graph: object[] = [maker, { '@type': 'WebSite', '@id': `${SITE_URL}#site`, name: SHOP_NAME, url: SITE_URL, inLanguage: LOCALE, publisher: { '@id': maker['@id'] } }]
  const { drink } = page, url = SITE_URL + page.path
  if (drink) {
    graph.push({ '@type': 'Product', name: drink.name, description: page.description, url, image: picture(page), category: 'Soft drinks', brand: { '@type': 'Brand', name: SHOP_NAME } })
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: SHOP_NAME, item: SITE_URL }, { '@type': 'ListItem', position: 2, name: drink.name, item: url }] })
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')
}
function head(page: PageInfo) {
  const title = safe(page.title), about = safe(page.description), url = safe(SITE_URL + page.path)
  if (!page.searchable) return `<title>${title}</title>\n    <meta name="robots" content="noindex">`
  return [
    `<title>${title}</title>`, `<meta name="description" content="${about}">`, `<link rel="canonical" href="${url}">`,
    '<meta name="robots" content="max-image-preview:large">',
    '<meta property="og:type" content="website">', `<meta property="og:site_name" content="${SHOP_NAME}">`, `<meta property="og:locale" content="${LOCALE.replace('-', '_')}">`,
    `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${about}">`, `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${picture(page)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${safe(page.drink ? `A can of ${page.drink.name}` : `${SHOP_NAME} soft drinks`)}">`,
    '<meta name="twitter:card" content="summary_large_image">', `<script type="application/ld+json">${facts(page)}</script>`
  ].join('\n    ')
}
const links = SITE_PAGES(SAMPLE_PRODUCTS).filter((p) => p.searchable)
const body = (page: PageInfo) => `<div class="plain-page page wrap"><h1>${safe(page.heading)}</h1>${page.words.map((w) => `<p>${safe(w)}</p>`).join('')}<ul>${
  links.map((p) => `<li><a href="./${p.path}">${safe(p.path ? p.heading : SHOP_NAME)}</a></li>`).join('')}</ul></div>`

/** Turns the shop's one page into a file for a particular address. */
export function fillPage(template: string, page: PageInfo, start = page.path === '404.html' ? new URL(SITE_URL).pathname : '../'.repeat(page.path.split('/').length - 1) || './') {
  const part = (html: string, name: string, text: string) => {
    const from = html.indexOf(`<!--${name}-->`), to = html.indexOf(`<!--/${name}-->`)
    if (from < 0 || to < from) throw new Error(`index.html needs <!--${name}--> and <!--/${name}-->`)
    return `${html.slice(0, from)}<!--${name}-->${text}${html.slice(to)}`
  }
  return part(part(template, 'head', head(page)), 'body', body(page)).replace(/(src|href)="\.\//g, `$1="${start}`)
}
export const sitemap = (pages: PageInfo[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  pages.filter((p) => p.searchable).map((p) => `  <url><loc>${safe(SITE_URL + p.path)}</loc></url>\n`).join('')}</urlset>\n`
export const robotsText = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`

export function sitePages(): Plugin {
  const pages = SITE_PAGES(SAMPLE_PRODUCTS)
  let folder = 'dist', serving = false
  return {
    name: 'site-pages',
    configResolved(config) {
      folder = config.build.outDir
      serving = config.command === 'serve'
    },
    // While editing, every address gets the same page, so files need their full path.
    transformIndexHtml: { order: 'pre', handler: (html) => serving ? fillPage(html, pages[0], '/') : html },
    closeBundle() {
      if (serving || !existsSync(join(folder, 'index.html'))) return
      const template = readFileSync(join(folder, 'index.html'), 'utf8')
      for (const page of pages) {
        const file = join(folder, page.path.endsWith('.html') ? page.path : `${page.path}index.html`)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, fillPage(template, page))
      }
      writeFileSync(join(folder, 'sitemap.xml'), sitemap(pages))
      writeFileSync(join(folder, 'robots.txt'), robotsText())
    }
  }
}
