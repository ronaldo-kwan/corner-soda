import { ShopError } from '../shared/types'

/** Checks one field at a time against a good example, so each message can go beside its own field. */
export function problemsIn<T extends object>(check: (input: unknown) => unknown, good: T, values: T): Partial<Record<keyof T, string>> {
  const problems: Partial<Record<keyof T, string>> = {}
  for (const key of Object.keys(values) as (keyof T)[]) {
    try {
      check({ ...good, [key]: values[key] })
    } catch (error) {
      problems[key] = error instanceof ShopError ? error.message : 'Check this.'
    }
  }
  return problems
}
export function focusFirstProblem(form: HTMLFormElement | null) {
  requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
}
