import { Link } from 'react-router'
import { useTitle } from '../page'

export function NotFound({ title = 'Page not found' }: { title?: string }) {
  useTitle(title)
  return (
    <div className="page wrap">
      <h1 tabIndex={-1}>{title}<span className="dot">.</span></h1>
      <p className="lead">It may have been moved or removed.</p>
      <Link className="main" to="/">Back to the shop</Link>
    </div>
  )
}
