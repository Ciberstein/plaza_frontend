import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router-dom'
import Header from './Header'

const FooterColumn = ({ title, links }) => (
  <div>
    <h2 className="font-sans text-[13px] font-semibold tracking-normal text-white">{title}</h2>
    <ul className="mt-4 flex flex-col gap-2.5">
      {links.map(({ to, label }) => (
        <li key={to}>
          <Link to={to} className="text-sm text-white/70 transition-colors hover:text-white">
            {label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
)

/**
 * `main` does not clamp its width. Each page opens its own `.shell`, which lets
 * a page run a section across the full window while everything inside it still
 * lines up with the header above.
 */
export const Public = () => {
  const { t } = useTranslation()

  const buy = [
    { to: '/', label: t('Common.Products') },
    { to: '/services', label: t('Common.Services') },
    { to: '/properties', label: t('Common.Properties') },
    { to: '/shops', label: t('Footer.Nav.Shops') },
  ]

  const sell = [
    { to: '/sell', label: t('Common.SellOnPlaza') },
    { to: '/dashboard', label: t('Footer.Nav.Shops.Own') },
    { to: '/listings', label: t('Header.Account.YourListings') },
    { to: '/sales', label: t('Header.Account.YourSales') },
  ]

  const account = [
    { to: '/account', label: t('Footer.Nav.Account') },
    { to: '/purchases', label: t('Header.Account.YourPurchases') },
    { to: '/saved', label: t('Header.Account.Saved') },
    { to: '/cart', label: t('Header.Cart.Label') },
  ]

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />

      <main className="grow">
        <Outlet />
      </main>

      {/* The one dark band on the page, at the very bottom, where a page ends.
          It is the same blue as the brand rather than a neutral black, so the
          footer belongs to the same shop as the awning above it. */}
      <footer className="mt-16 bg-accent-deep text-white">
        <div aria-hidden className="awning opacity-90" />

        <div className="shell grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <span className="block font-display text-2xl leading-none font-extrabold tracking-[-0.04em]">
              Plaza
            </span>
            <p className="mt-4 text-sm leading-relaxed text-white/70">{t('Footer.Tagline')}</p>
          </div>

          <nav
            aria-label={t('Footer.Nav.Label')}
            className="grid gap-10 sm:col-span-2 sm:grid-cols-3 lg:col-span-3"
          >
            <FooterColumn title={t('Footer.Col.Buy')} links={buy} />
            <FooterColumn title={t('Footer.Col.Sell')} links={sell} />
            <FooterColumn title={t('Footer.Col.Account')} links={account} />
          </nav>
        </div>

        <div className="border-t border-white/15">
          <p className="shell py-5 text-[13px] text-white/60">
            {t('Footer.Rights', { year: new Date().getFullYear() })}
          </p>
        </div>
      </footer>
    </div>
  )
}
