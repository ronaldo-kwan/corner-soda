import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { STATES, addressProblems, joinAddress, type Address } from '../../shared/address'
import { TEST_CARDS, cardBrand, cardProblems, groupCard, groupExpiry, toPayment, type Card } from '../../shared/card'
import { checkCustomer } from '../../shared/rules'
import { SHOP_NAME, formatPrice } from '../../shared/shop'
import { CARD_BRANDS, type Customer } from '../../shared/types'
import { useCart } from '../cart-context'
import { CartLines, Totals, useCartLines } from '../components/CartLines'
import { Field } from '../components/Field'
import { focusFirstProblem, problemsIn } from '../form'
import { rememberOrder } from '../my-orders'
import { useColour, useTitle } from '../page'
import { toShopError, useShop } from '../shop-context'

type Person = Pick<Customer, 'name' | 'email'>
/** Correct details, so checking one field never fails because of another. */
const GOOD: Person = { name: 'Name', email: 'name@example.com' }
const testCard = (number: string): Card => ({ number, expiry: `12/${String(new Date().getFullYear() + 2).slice(-2)}`, code: '123' })
const STEPS: (keyof Person | keyof Address | keyof Card)[][] = [['name', 'email'], ['street', 'suburb', 'state', 'postcode'], ['number', 'expiry', 'code']]
const NEXT = ['Continue to delivery', 'Continue to payment']

export function Checkout() {
  const { store, reload } = useShop(), { clear } = useCart(), { lines, total, ready } = useCartLines(), go = useNavigate()
  const [step, setStep] = useState(0), [customer, setCustomer] = useState<Person>({ name: '', email: '' })
  const [address, setAddress] = useState<Address>({ street: '', suburb: '', state: '', postcode: '' })
  // The card lives only in this page's memory. Only its brand and last four digits are handed on.
  const [card, setCard] = useState<Card>({ number: '', expiry: '', code: '' })
  const [problems, setProblems] = useState<Partial<Record<string, string>>>({}), [error, setError] = useState(''), [sending, setSending] = useState(false)
  const form = useRef<HTMLFormElement>(null), busy = useRef(false)
  useTitle('Checkout')
  useColour()

  const find = (at: number) => {
    const all: Partial<Record<string, string>> = { ...problemsIn((person) => checkCustomer({ ...person as Person, address: 'x' }), GOOD, customer), ...addressProblems(address), ...cardProblems(card) }
    return Object.fromEntries(STEPS[at].filter((key) => all[key]).map((key) => [key, all[key]]))
  }
  const show = (found: Partial<Record<string, string>>) => {
    setProblems(found)
    focusFirstProblem(form.current)
  }
  const open = (at: number) => {
    setStep(at)
    setProblems({})
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('.step.now input, .step.now textarea')?.focus())
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = find(step)
    if (Object.keys(found).length) return show(found)
    if (step < 2) return open(step + 1)
    // A ref, because a disabled button only takes effect on the next render.
    if (busy.current || !ready) return
    busy.current = true
    setSending(true)
    setError('')
    try {
      const order = await store.placeOrder({ customer: { ...customer, address: joinAddress(address) }, payment: toPayment(card.number), lines: lines.map(({ productId, quantity }) => ({ productId, quantity })) })
      rememberOrder(order.id)
      clear()
      void go('/orders', { state: { placed: order.id }, replace: true })
      void reload()
    } catch (e) {
      setError(toShopError(e).message)
      await reload()
    }
    busy.current = false
    setSending(false)
  }
  const person = (key: keyof Person) => ({ value: customer[key], problem: problems[key], onChange: (value: string) => setCustomer({ ...customer, [key]: value }) })
  const part = (key: keyof Address) => ({ value: address[key], problem: problems[key], onChange: (value: string) => setAddress({ ...address, [key]: value }) })
  const brand = cardBrand(card.number), saved = window.SHOP_MODE === 'server' ? 'and only the card type and last four digits are saved' : 'and your card is not saved'

  const steps: [title: string, summary: string, fields: ReactNode][] = [
    ['Contact', `${customer.name}, ${customer.email}`, <div className="two">
      <Field label="Name" autoComplete="name" {...person('name')} />
      <Field label="Email" type="email" autoComplete="email" {...person('email')} />
    </div>],
    ['Delivery', joinAddress(address), <>
      <Field label="Street address" autoComplete="address-line1" {...part('street')} />
      <Field label="Suburb" autoComplete="address-level2" {...part('suburb')} />
      <div className="two">
        <Field label="State" options={STATES} autoComplete="address-level1" {...part('state')} />
        <Field label="Postcode" inputMode="numeric" maxLength={4} autoComplete="postal-code" {...part('postcode')} />
      </div>
    </>],
    ['Payment', '', <div className="card-form">
      <Field label="Card number" value={card.number} problem={problems.number} inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000"
        onChange={(text) => setCard({ ...card, number: groupCard(text) })} extra={<span className="brands">{CARD_BRANDS.filter((b) => !brand || b === brand).map((b) => <span key={b}>{b}</span>)}</span>} />
      <div className="two">
        <Field label="Expiry" value={card.expiry} problem={problems.expiry} inputMode="numeric" autoComplete="off" placeholder="MM/YY" onChange={(text) => setCard({ ...card, expiry: groupExpiry(text) })} />
        <Field label="Security code" value={card.code} problem={problems.code} inputMode="numeric" autoComplete="off" placeholder="000" maxLength={3} onChange={(code) => setCard({ ...card, code })} />
      </div>
      <div className="tests">{CARD_BRANDS.map((b) => <button className="what" type="button" key={b} onClick={() => {
        setCard(testCard(TEST_CARDS[b]))
        setProblems({})
      }}>Use a test {b}</button>)}</div>
    </div>]
  ]
  return (
    <>
      <div className="pay-bar"><div className="wrap">
        <Link className="logo" to="/">{SHOP_NAME}</Link>
        <Link className="pill" to="/">← Back<span className="wide-only"> to the shop</span></Link>
      </div></div>
      {!lines.length ? (
        <div className="page wrap"><h1 tabIndex={-1}>Checkout<span className="dot">.</span></h1><p className="lead">Your cart is empty.</p><Link className="main" to="/">Back to the drinks</Link></div>
      ) : (
        <div className="checkout wrap">
          <div>
            <h1 tabIndex={-1}>Checkout<span className="dot">.</span></h1>
            <form ref={form} onSubmit={submit} noValidate>
              {steps.map(([title, summary, fields], i) => (
                <section className={i === step ? 'step now' : i < step ? 'step done' : 'step'} key={title} aria-label={title}>
                  <h2><span className="number">{i + 1}</span>{title}
                    {i < step && <><span className="summary">{summary}</span><button type="button" aria-label={`Edit ${title.toLowerCase()}`} onClick={() => open(i)}>Edit</button></>}</h2>
                  {i === step && fields}
                </section>
              ))}
              {error && <p className="problem big" role="alert">{error}</p>}
              {/* Keep this until real payments work. People type real details here, so they need to know. */}
              <p className="notice">We're not taking payments yet. You won't be charged, nothing will be sent out, {saved}.</p>
              <button className="main" type="submit" disabled={step === 2 && (sending || !ready)}>
                {NEXT[step] ?? (sending ? 'Placing order' : `Place order · ${formatPrice(total)}`)}
              </button>
            </form>
          </div>
          <aside className="summary-box" aria-label="Order summary"><h2 className="eyebrow">Order summary</h2><CartLines /><Totals total={total} /></aside>
        </div>
      )}
    </>
  )
}
