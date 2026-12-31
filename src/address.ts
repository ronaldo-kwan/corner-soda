/** The folder the shop is in, worked out from where its own code was loaded. */
export const baseOf = (script: string) => new URL('..', script).pathname.replace(/\/$/, '') || '/'

/** Addresses used to look like /#/about. Links people saved back then still work. */
export function modernAddress(hash: string, base: string) {
  if (!hash.startsWith('#/')) return null
  return `${base.replace(/\/$/, '')}/${hash.slice(2).replace(/^\/+/, '')}`
}

/** The icon's address is written relative to the page, so set it in full before the page's address changes. */
export function keepIcon() {
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (icon) icon.href = icon.href
}
