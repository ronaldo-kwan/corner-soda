import { useRef } from 'react'
import { Modal } from './Modal'

export type Question = { text: string, yes: string, run(): Promise<void> }
export function Confirm({ question, onDone }: { question: Question | null, onDone(): void }) {
  // The question stays in place while the dialog fades away.
  const last = useRef(question)
  if (question) last.current = question
  return (
    <Modal open={question !== null} onClose={onDone} label={last.current?.text ?? 'Are you sure?'} className="confirm">
      <p>{last.current?.text}</p>
      <div className="buy">
        <button className="plain" type="button" autoFocus onClick={onDone}>Cancel</button>
        <button className="main" type="button" onClick={() => {
          onDone()
          void question?.run()
        }}>{last.current?.yes}</button>
      </div>
    </Modal>
  )
}
