import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { FRUIT_LOOK, formatPrice } from '../../shared/shop'
import type { Fruit, Product } from '../../shared/types'
import { loading } from '../loading'
import { play, useCalm } from '../motion/calm'
import { ribbonPaths } from '../motion/path'
import type { Story as Engine } from '../three/story'
import { AddToCart } from './AddToCart'
import { stillOf } from './CanPicture'
import { FlavourSwitch } from './FlavourSwitch'
import { Headline } from './Headline'

export const LINES: Record<Fruit, string[]> = { Lemon: ['Squeeze', 'the day'], Cherry: ['Cherry', 'on top'], Lime: ['Stay', 'sharp'], Blueberry: ['Out of', 'the blue'] }
const FIRST = ribbonPaths(0, 0)
export const tasteLine = ([a, b, c]: Product['notes']) => `${a}, ${b.toLowerCase()} and ${c.toLowerCase()}`

export function Story({ product, fruits, onFlavour, onIngredients, firstButton }: {
  product: Product, fruits: Fruit[], onFlavour(fruit: Fruit): void, onIngredients(): void, firstButton: RefObject<HTMLDivElement | null>
}) {
  const { fruit, name, juice, notes } = product, calm = useCalm(), [flat, setFlat] = useState(false)
  const story = useRef<HTMLDivElement>(null), hero = useRef<HTMLElement>(null), sticky = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const ribbons = useRef<SVGSVGElement>(null), words = useRef<HTMLDivElement>(null), facts = useRef<HTMLDivElement>(null), about = useRef<HTMLParagraphElement>(null)
  const engine = useRef<Engine | null>(null), info = useRef(product)
  info.current = product

  useEffect(() => {
    let over = false
    // The 3D code is a separate download, so the text and buttons work before it arrives.
    void import('../three/story').then(async ({ createStory }) => {
      if (over) return
      engine.current = createStory({
        story: story.current!, hero: hero.current!, sticky: sticky.current!, canvas: canvas.current!, words: words.current!, calm,
        ribbons: [...ribbons.current!.querySelectorAll<SVGPathElement>('path')], rows: [...words.current!.children] as HTMLElement[], onLost: () => setFlat(true)
      })
      loading.ready()
      // The fruit drops once, so it waits until people can see it.
      await loading.opened
      if (!over) engine.current?.choose(info.current)
    }).catch(() => {
      loading.ready()
      if (!over) setFlat(true)
    })
    return () => {
      over = true
      engine.current?.stop()
      engine.current = null
    }
  }, [calm])
  const printed = JSON.stringify([name, fruit, juice, notes])
  const drawn = useRef(printed)
  useEffect(() => {
    if (drawn.current === printed) return
    drawn.current = printed
    engine.current?.choose(info.current)
  }, [printed])
  useLayoutEffect(() => {
    play(about.current, [{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 320 })
    play(firstButton.current, [{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 50 })
  }, [product.id, firstButton])
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      const box = facts.current!, parts = [box.querySelector('h2'), ...box.querySelectorAll('dl div'), box.querySelector('button')]
      parts.forEach((part, i) => play(part, [{ opacity: 0, transform: 'translateX(140px)' }, { opacity: 1, transform: 'none' }], { duration: 850, delay: i * 85 }))
    }, { threshold: 0.25 })
    seen.observe(facts.current!)
    return () => seen.disconnect()
  }, [])

  const row = Array<string[]>(6).fill(notes).flat()
  return (
    <div className="story" ref={story}>
      <div className="sticky" ref={sticky} aria-hidden="true">
        <svg className="ribbons" ref={ribbons} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ribbon-a" x1="0" y1="1" x2="1" y2="0"><stop className="a1" offset="0" /><stop className="a2" offset=".55" /><stop className="a3" offset="1" /></linearGradient>
            <linearGradient id="ribbon-b" x1="0" y1="0" x2="1" y2="1"><stop className="b1" offset="0" /><stop className="b2" offset="1" /></linearGradient>
          </defs>
          {FIRST.map((d, i) => <path key={i} d={d} fill={i ? 'url(#ribbon-b)' : 'url(#ribbon-a)'} />)}
        </svg>
        <div className="words" ref={words}><div>{row.join('. ')}.</div><div>{[...row].reverse().join('. ')}.</div></div>
        {flat ? <span className="plain-can big-can" style={{ background: FRUIT_LOOK[fruit].colour }} /> : null}
        <canvas className="hero3d" ref={canvas} hidden={flat} />
      </div>
      <section className="hero" ref={hero} aria-label="Pick your fizz"><div className="copy wrap">
        <FlavourSwitch fruits={fruits} value={fruit} onChange={onFlavour} />
        <Headline lines={LINES[fruit]} />
        <p className="about" ref={about}><b>{name}</b><span>{product.description}</span></p>
        <div className="buy" ref={firstButton}>
          <AddToCart id={product.id} name={name} picture={() => stillOf(product)} from={() => engine.current?.canBox()} onAdded={() => engine.current?.lift()}>
            Add to cart <svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 8h17M12 2l6 6-6 6" /></svg>
          </AddToCart>
          <div className="cost"><b>{formatPrice(product.priceCents)}</b><span>{product.stock > 0 && product.stock < 5 ? `Only ${product.stock} left` : '330 ml'}</span></div>
        </div>
      </div></section>
      <section className="detail" aria-label="About this drink"><div className="wrap"><div className="facts copy" ref={facts}>
        <h2>{name}<span className="dot">.</span></h2>
        <dl><div><dt>Fizz</dt><dd>{product.fizz}</dd></div><div><dt>Real juice</dt><dd>{juice}%</dd></div><div><dt>330 ml can</dt><dd>{formatPrice(product.priceCents)}</dd></div></dl>
        <button className="plain" type="button" onClick={onIngredients}>What's in it?</button>
      </div></div></section>
      <section className="hero taste" aria-label="How it tastes"><div className="wrap"><p>{tasteLine(notes)}.</p></div></section>
    </div>
  )
}
