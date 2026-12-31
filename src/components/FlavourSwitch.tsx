import type { CSSProperties } from 'react'
import type { Fruit } from '../../shared/types'

// A little brighter than the page colours, so the dots show up on black.
const DOT: Record<Fruit, string> = { Lemon: '#FFC917', Cherry: '#FF4D6D', Lime: '#8FD014', Blueberry: '#6E7DFF' }
export function FlavourSwitch({ fruits, value, onChange }: { fruits: Fruit[], value: Fruit, onChange(fruit: Fruit): void }) {
  return (
    <fieldset className="pick">
      <legend className="sr">Pick your fizz</legend>
      <div className="stops" style={{ '--i': fruits.indexOf(value), '--n': fruits.length } as CSSProperties}>
        {fruits.map((fruit) => (
          <label key={fruit} style={{ '--s': DOT[fruit] } as CSSProperties}>
            <input type="radio" name="flavour" value={fruit} checked={fruit === value} onChange={() => onChange(fruit)} /><span>{fruit}</span>
          </label>
        ))}
      </div>
      <div className="eyebrow" aria-hidden="true">Pick your fizz</div>
    </fieldset>
  )
}
