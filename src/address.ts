/** The folder the shop is in, worked out from where its own code was loaded. */
export const baseOf = (script: string) => new URL('..', script).pathname.replace(/\/$/, '') || '/'

/** Addresses used to look like /#/about. Links people saved back then still work. */
export function modernAddress(hash: string, base: string) {
  if (!hash.startsWith('#/')) return null
  return `${base.replace(/\/$/, '')}/${hash.slice(2).replace(/^\/+/, '')}`
}
