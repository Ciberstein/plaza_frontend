import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import clsx from 'clsx'

// Everything a seller does lives behind one of these. Kept as data so adding a
// page to the panel is one line, and so the order is the order of the work: you
// publish, somebody asks, somebody buys, you hand it over, and the businesses
// and their invitations are the setup behind all of it.
const TABS = [
  ['/listings', 'Header.Account.YourListings'],
  ['/sales', 'Header.Account.YourSales'],
  ['/questions', 'Header.Account.Questions'],
  ['/visits', 'Visits.Title'],
  ['/dashboard', 'Header.Account.YourShops'],
  ['/invitations', 'Invitations.Title'],
]

const tab = ({ isActive }) =>
  clsx(
    'block whitespace-nowrap border-b-2 px-3.5 py-3 text-sm transition-colors',
    isActive
      ? 'border-accent font-semibold text-accent'
      : 'border-transparent font-medium text-muted hover:text-ink',
  )

/**
 * The frame every seller page sits in: a title, one sentence, the page's main
 * action, and the tabs that move between the other pages of the panel.
 *
 * One component instead of six copies of the same header, which is how the
 * pages drifted apart in the first place: each had a slightly different gap
 * under its heading, and none of them could be reached from the others without
 * going back to the account menu.
 */
const Console = ({ title, intro = null, action = null, children }) => {
  const { t } = useTranslation()

  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="shell pt-8">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="max-w-prose">
              <h1 className="font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-ink">
                {title}
              </h1>
              {intro && <p className="mt-2 text-[15px] leading-relaxed text-muted">{intro}</p>}
            </div>
            {action}
          </div>

          <nav aria-label={t('Console.Nav')} className="mt-6">
            <ul className="-mb-px flex gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
              {TABS.map(([to, label]) => (
                <li key={to}>
                  <NavLink to={to} className={tab}>{t(label)}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className="shell py-8 sm:py-10">{children}</div>
    </>
  )
}

export default Console
