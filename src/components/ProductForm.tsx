import { useEffect, useRef, useState, type FormEvent } from 'react'
import { checkProduct } from '../../shared/rules'
import { SAMPLE_PRODUCTS } from '../../shared/sample-products'
import { parsePrice } from '../../shared/shop'
import { FIZZ, FRUITS, type NewProduct, type Product } from '../../shared/types'
import { focusFirstProblem, problemsIn } from '../form'
import { toShopError } from '../shop-context'
import type { CanInfo } from '../three/can'
import { CanPicture } from './CanPicture'
import { Field } from './Field'

const EMPTY = { name: '', description: '', fruit: 'Lemon', fizz: 'Medium', juice: '', note1: '', note2: '', note3: '', ingredients: '', calories: '', sugar: '', price: '', stock: '' }
type Values = typeof EMPTY
const toValues = (p: Product): Values => ({
  name: p.name, description: p.description, fruit: p.fruit, fizz: p.fizz, juice: String(p.juice), note1: p.notes[0], note2: p.notes[1], note3: p.notes[2],
  ingredients: p.ingredients, calories: String(p.calories), sugar: String(p.sugar), price: (p.priceCents / 100).toFixed(2), stock: String(p.stock)
})
const whole = (text: string) => /^\d+$/.test(text.trim()) ? Number(text) : NaN
const { id: _, ...GOOD } = SAMPLE_PRODUCTS[0]
const toProduct = (v: Values) => ({
  name: v.name, description: v.description, fruit: v.fruit, fizz: v.fizz, juice: whole(v.juice), notes: [v.note1, v.note2, v.note3],
  ingredients: v.ingredients, calories: whole(v.calories), sugar: whole(v.sugar), priceCents: parsePrice(v.price) ?? NaN, stock: whole(v.stock)
}) as NewProduct

export function ProductForm({ product, onSave, onCancel }: { product?: Product, onSave(input: NewProduct): Promise<void>, onCancel(): void }) {
  const [values, setValues] = useState(product ? toValues(product) : EMPTY)
  const [problems, setProblems] = useState<Partial<Record<keyof NewProduct, string>>>({}), [error, setError] = useState('')
  const form = useRef<HTMLFormElement>(null), busy = useRef(false)
  const input = toProduct(values), info: CanInfo = { name: values.name.trim() || 'New drink', fruit: input.fruit, juice: input.juice || 0, notes: input.notes }
  // The picture waits until typing stops, because each one takes a moment to draw.
  const [preview, setPreview] = useState(info), printed = JSON.stringify(info)
  useEffect(() => {
    const timer = setTimeout(() => setPreview(JSON.parse(printed)), 500)
    return () => clearTimeout(timer)
  }, [printed])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy.current) return
    const found = problemsIn(checkProduct, GOOD, input)
    if (parsePrice(values.price) === null) found.priceCents = 'Enter a price like 12.50.'
    setProblems(found)
    if (Object.keys(found).length) return focusFirstProblem(form.current)
    busy.current = true
    setError('')
    await onSave(input).catch((e) => setError(toShopError(e).message))
    busy.current = false
  }
  const at = (key: keyof Values) => ({ value: values[key], onChange: (value: string) => setValues({ ...values, [key]: value }) })
  const Pick = (label: string, key: 'fruit' | 'fizz', options: readonly string[]) => (
    <div className="field"><label htmlFor={`pick-${key}`}>{label}</label>
      <select id={`pick-${key}`} value={values[key]} onChange={(e) => at(key).onChange(e.target.value)}>{options.map((o) => <option key={o}>{o}</option>)}</select></div>
  )
  return (
    <form ref={form} className="drink-form" onSubmit={submit} noValidate>
      <div className="panel-pic"><CanPicture info={preview} label="" /></div>
      <Field label="Name" {...at('name')} problem={problems.name} />
      <div className="two">{Pick('Flavour', 'fruit', FRUITS)}{Pick('Fizz', 'fizz', FIZZ)}</div>
      <div className="two">
        <Field label="Price" inputMode="decimal" placeholder="2.50" {...at('price')} problem={problems.priceCents} />
        <Field label="Stock" inputMode="numeric" {...at('stock')} problem={problems.stock} />
      </div>
      <Field label="Description" lines={2} {...at('description')} problem={problems.description} />
      <div className="three">
        <Field label="First taste" {...at('note1')} problem={values.note1.trim() && values.note1.trim().length <= 20 ? undefined : problems.notes} />
        <Field label="Second taste" {...at('note2')} problem={values.note2.trim() && values.note2.trim().length <= 20 ? undefined : problems.notes} />
        <Field label="Third taste" {...at('note3')} problem={values.note3.trim() && values.note3.trim().length <= 20 ? undefined : problems.notes} />
      </div>
      <Field label="Ingredients" lines={3} {...at('ingredients')} problem={problems.ingredients} />
      <div className="three">
        <Field label="Real juice (%)" inputMode="numeric" {...at('juice')} problem={problems.juice} />
        <Field label="Calories" inputMode="numeric" {...at('calories')} problem={problems.calories} />
        <Field label="Sugar (g)" inputMode="numeric" {...at('sugar')} problem={problems.sugar} />
      </div>
      {error && <p className="problem big" role="alert">{error}</p>}
      <div className="buy"><button className="main" type="submit">Save drink</button><button className="plain" type="button" onClick={onCancel}>Cancel</button></div>
    </form>
  )
}
