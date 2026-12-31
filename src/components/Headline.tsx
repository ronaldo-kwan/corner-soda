import { useLayoutEffect, useRef } from 'react'
import { play } from '../motion/calm'

/** Rolls a headline in letter by letter. Screen readers get it as one phrase. */
export function Headline({ lines }: { lines: string[] }) {
  const box = useRef<HTMLHeadingElement>(null), text = lines.join(' ')
  useLayoutEffect(() => {
    box.current?.querySelectorAll('.line').forEach((line, row) => line.querySelectorAll('b').forEach((letter, i) => {
      if (letter.className) play(letter, [{ transform: 'translateY(-260%) scale(.7)' }, { transform: 'none', offset: 0.55 }, { transform: 'translateY(-38%)', offset: 0.74 }, { transform: 'none' }], { duration: 900, delay: 520, easing: 'ease-in-out' })
      else play(letter, [{ transform: 'translateY(115%) rotate(14deg)' }, { transform: 'none' }], { duration: 720, delay: 90 + row * 110 + i * 24 })
    }))
  }, [text])
  return (
    <h1 ref={box} tabIndex={-1} aria-label={`${text}.`}>
      {lines.map((line, row) => (
        <span className="line" aria-hidden="true" key={`${text}${row}`}>
          {[...line].map((letter, i) => <b key={i}>{letter}</b>)}
          {row === lines.length - 1 && <b className="dot">.</b>}
        </span>
      ))}
    </h1>
  )
}
