import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string, value: string, problem?: string, onChange(value: string): void, lines?: number, options?: readonly string[], extra?: ReactNode
}
export function Field({ label, value, problem, onChange, lines, options, extra, className, ...rest }: Props) {
  const id = useId()
  const shared = { id, value, 'aria-invalid': problem ? true : undefined, 'aria-describedby': problem ? `${id}p` : undefined }
  return (
    <div className={`field ${className ?? ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        {options ? <select {...shared} autoComplete={rest.autoComplete} onChange={(e) => onChange(e.target.value)}><option value="">Choose</option>{options.map((o) => <option key={o}>{o}</option>)}</select>
          : lines ? <textarea {...shared} rows={lines} autoComplete={rest.autoComplete} onChange={(e) => onChange(e.target.value)} />
          : <input {...rest} {...shared} onChange={(e) => onChange(e.target.value)} />}
        {extra}
      </div>
      {problem && <p className="problem" id={`${id}p`}>{problem}</p>}
    </div>
  )
}
