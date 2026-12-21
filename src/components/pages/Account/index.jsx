import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  BuildingStorefrontIcon,
  HeartIcon,
  ShoppingBagIcon,
  TagIcon,
} from '@heroicons/react/24/outline'
import { Avatar } from '../../ui'
import { useAuth } from '../../../context/auth'
import { useResource } from '../../../hooks/useResource'
import accountService from '../../../services/account.services'
import Email from './partials/Email'
import Password from './partials/Password'
import Profile from './partials/Profile'
import Verify from './partials/Verify'

const Account = () => {
  const { t } = useTranslation()
  const { account: session, setAccount } = useAuth()

  const load = useCallback(() => accountService.me(), [])
  const { data, loading } = useResource(load, 'me')

  // Held locally as well as in the session so a save updates this page and the
  // header at the same time, without a refetch.
  const [edited, setEdited] = useState(null)
  const me = edited ?? data

  const apply = (updated) => {
    setEdited(updated)
    setAccount(current => ({ ...current, ...updated }))
  }

  if (loading && !me) {
    return (
      <div className="shell py-8 sm:py-10" aria-hidden>
        <div className="mx-auto flex max-w-2xl flex-col gap-5">
          <div className="panel h-28 animate-pulse" />
          <div className="panel h-56 animate-pulse" />
        </div>
      </div>
    )
  }

  if (!me) return null

  // Where a person goes from here. The settings below are what the page is
  // for, but most visits to an account page are somebody looking for the way
  // to something else — an order, a saved listing — and the account menu is
  // the only other place those links live.
  const shortcuts = [
    { to: '/purchases', icon: <ShoppingBagIcon className="size-5 text-faint" />, label: t('Header.Account.YourPurchases') },
    { to: '/saved', icon: <HeartIcon className="size-5 text-faint" />, label: t('Header.Account.Saved') },
    { to: '/listings', icon: <TagIcon className="size-5 text-faint" />, label: t('Header.Account.YourListings') },
    { to: '/dashboard', icon: <BuildingStorefrontIcon className="size-5 text-faint" />, label: t('Header.Account.YourShops') },
  ]

  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="shell flex flex-wrap items-center gap-5 py-8">
          <Avatar account={me} size="lg" />
          <div className="min-w-0">
            <h1 className="font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-ink">
              {t('Header.Account.YourAccount')}
            </h1>
            <p className="mt-1 truncate text-[15px] text-muted">
              {t('Account.SignedInAs', { email: session?.email })}
            </p>
          </div>
        </div>
      </div>

      <div className="shell grid items-start gap-8 py-8 sm:py-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label={t('Header.Account.YourAccount')} className="panel p-2 lg:sticky lg:top-36">
          <ul className="flex flex-col">
            {shortcuts.map(({ to, icon, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex items-center gap-3 rounded-pz-sm px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-sunk hover:text-accent"
                >
                  {icon}
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex max-w-2xl flex-col gap-5">
          <Verify me={me} onChange={apply} />
          <Profile me={me} onChange={apply} />
          <Email me={me} onChange={apply} />
          <Password />
        </div>
      </div>
    </>
  )
}

export default Account
