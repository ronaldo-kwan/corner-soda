import type { ShopError } from '../../shared/types'

export function ErrorPanel({ error, onRetry, onReset }: { error: ShopError, onRetry(): void, onReset(): void }) {
  const damaged = error.code === 'storage_damaged'
  return (
    <div className="page wrap" role="alert">
      <h1 tabIndex={-1}>Something<br />went flat<span className="dot">.</span></h1>
      <p className="lead">{error.message}</p>
      <button className="main" type="button" onClick={damaged ? onReset : onRetry}>{damaged ? 'Reset the shop' : 'Try again'}</button>
    </div>
  )
}
