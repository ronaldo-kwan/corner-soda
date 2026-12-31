import { Link } from 'react-router'
import { STATES } from '../../shared/address'
import { ABOUT_TITLE } from '../../shared/seo'
import { SHOP_NAME } from '../../shared/shop'
import { EmailLink } from '../components/EmailLink'
import { PackPicture, packContents } from '../components/MixedPack'
import { useColour, useTitle } from '../page'
import { useShop } from '../shop-context'

export function About() {
  const { products } = useShop(), cans = packContents(products)
  const juice = Math.round(products.reduce((sum, p) => sum + p.juice, 0) / products.length)
  useTitle(ABOUT_TITLE)
  useColour()
  return (
    <div className="page wrap company">
      <h1 tabIndex={-1}>Proudly Aussie<br /> big fizz<span className="dot">.</span></h1>
      <div className="company-top">
        <div>
          <p className="lead">{SHOP_NAME} is an Australian shop that makes one kind of thing: soft drinks with real fruit juice and loud flavours.</p>
          <p className="lead">Every drink comes in one size, tells you exactly what's in the can, and can be sent to any state or territory.</p>
          <Link className="main" to="/" state={{ to: 'drinks' }}>See the drinks</Link>
        </div>
        {/* These are worked out from the drinks on sale, so they stay true when the drinks change. */}
        {products.length > 0 && (
          <dl>
            <div><dd>{products.length}</dd><dt>{products.length === 1 ? 'drink' : 'drinks'} on the shelf</dt></div>
            <div><dd>{juice}%</dd><dt>real juice on average</dt></div>
            <div><dd>330</dd><dt>ml in every can</dt></div>
            <div><dd>{STATES.length}</dd><dt>states and territories we deliver to</dt></div>
          </dl>
        )}
      </div>
      <section className="pack" aria-label="Email us">
        <div>{cans.length > 0 && <PackPicture drinks={cans} label="The drinks, side by side" />}</div>
        <div><span className="fruit">Email us</span><h2><EmailLink /></h2><p>Questions about a drink or an order? Send us a message.</p></div>
      </section>
    </div>
  )
}
