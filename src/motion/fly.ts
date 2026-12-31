import { isCalm, play } from './calm'
import { mix } from './path'

/** Sends a picture along an arc into the cart button, which then wobbles. */
export async function flyToCart(image: string | null, from: DOMRect): Promise<void> {
  const cart = document.querySelector('[data-cart]')
  if (!image || !cart || isCalm() || typeof document.body.animate !== 'function') return
  const end = cart.getBoundingClientRect(), size = Math.min(300, from.width)
  const x = from.left + from.width / 2 - size / 2, y = from.top + from.height / 2 - size / 2
  const dx = end.left + end.width / 2 - size / 2, dy = end.top + end.height / 2 - size / 2
  const picture = Object.assign(new Image(size, size), { src: image, alt: '', className: 'fly' })
  document.body.append(picture)
  const path = Array.from({ length: 13 }, (_, i) => {
    const k = i / 12
    return { transform: `translate(${mix(x, dx, k)}px,${mix(y, dy, k) - Math.sin(k * Math.PI) * 130}px) rotate(${k * 380}deg) scale(${mix(1, 0.1, k)})` }
  })
  await picture.animate(path, { duration: 780, easing: 'cubic-bezier(.45,0,.7,.6)' }).finished.catch(() => {})
  picture.remove()
  play(cart, [{ transform: 'none' }, { transform: 'scale(1.35) rotate(-12deg)' }, { transform: 'scale(.92) rotate(7deg)' }, { transform: 'none' }], { duration: 480 })
}
