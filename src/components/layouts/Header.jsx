import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Popover,
  PopoverButton,
  PopoverPanel,
} from '@headlessui/react'
import {
  Bars3Icon,
  ChevronDownIcon,
  GlobeAltIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { CheckIcon } from '@heroicons/react/20/solid'
import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useMatch, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/auth'
import { useCart } from '../../context/cart'
import { useLanguage } from '../../context/language'
import { useMeta } from '../../context/meta'
import { option, panel } from '../ui/styles'
import { Avatar } from '../ui'
import { withCategoryLabels } from '../../utils/vocabulary'
import members from '../../services/members.services'

/**
 * The wordmark, in the brand blue on a white header, with a solid rule under
 * it.
 */
const Wordmark = () => {
  const { t } = useTranslation()

  return (
    <Link to="/" className="group shrink-0" aria-label={t('Header.Wordmark.Home')}>
      <span className="block font-display text-[28px] leading-none font-extrabold tracking-[-0.04em] text-accent">
        Plaza
      </span>
      <span
        aria-hidden
        className="mt-1.5 block h-0.75 w-full rounded-full bg-accent transition-transform duration-200 ease-pz group-hover:scale-x-105"
      />
    </Link>
  )
}

/**
 * Search, with the category picker built into the same bar.
 *
 * The categories used to be a row of links under the header, which is fine for
 * six and breaks at twenty: they either wrapped onto a second line or scrolled
 * sideways, and a nav you have to drag is a nav nobody reads past the third
 * item. A list holds any number of them in the same space.
 *
 * Picker, hairline, field and submit share one rounded container rather than
 * sitting next to each other, because the scope and the words being searched
 * are one question. Two adjacent controls would read as two.
 */
const Search = () => {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { categories: rawCategories } = useMeta()
  const all = withCategoryLabels(language, rawCategories)
  const [params] = useSearchParams()
  const navigate = useNavigate()

  // The open category comes from the URL rather than from state, so the picker
  // still shows the right thing after a reload or a back button.
  const match = useMatch('/c/:category')
  const onServices = useMatch('/services')
  const slug = match?.params.category ?? null
  const q = params.get('q')?.trim() ?? ''

  // Which aisle this search is in. A category slug is unique across both
  // trees, so an open category answers it; otherwise the route does. The
  // picker then offers that tree alone — twenty-six parents in one list, half
  // of which cannot hold what you are looking at, is not a picker.
  const aisle = all.find(c => c.slug === slug)?.kind ?? (onServices ? 'service' : 'good')
  const categories = all.filter(c => c.kind === aisle)
  const root = aisle === 'service' ? '/services' : '/'

  const go = (nextSlug, query) => {
    const search = query ? `?q=${encodeURIComponent(query)}` : ''
    navigate(nextSlug ? `/c/${nextSlug}${search}` : `${root}${search}`)
  }

  const submit = (event) => {
    event.preventDefault()
    go(slug, new FormData(event.currentTarget).get('q').toString().trim())
  }

  const label = categories.find(c => c.slug === slug)?.label ?? t('Header.Search.All')

  return (
    <form
      role="search"
      onSubmit={submit}
      className={clsx(
        'flex h-12 w-full items-stretch rounded-pz-sm border-2 border-accent bg-surface',
        'transition-[border-color,box-shadow] duration-150',
        'focus-within:ring-4 focus-within:ring-accent/15',
      )}
    >
      <Listbox value={slug} onChange={next => go(next, q)}>
        <ListboxButton
          aria-label={t('Header.Search.InCategory', { category: label })}
          className={clsx(
            'flex cursor-pointer items-center gap-1 border-r border-line bg-sunk px-4 text-[13px] font-medium text-ink',
            'transition-colors hover:bg-line focus-visible:outline-offset-0',
          )}
        >
          <span className="max-w-24 truncate sm:max-w-40">{label}</span>
          <ChevronDownIcon className="size-4 shrink-0" />
        </ListboxButton>

        <ListboxOptions
          anchor="bottom start"
          transition
          className={clsx(panel, 'w-64 origin-top transition duration-100 ease-out data-closed:scale-98 data-closed:opacity-0')}
        >
          <ListboxOption value={null} className={option}>
            <span className="truncate group-data-selected:font-semibold group-data-selected:text-link">
              {t('Header.Search.All')}
            </span>
            <CheckIcon className="size-4 shrink-0 text-link opacity-0 group-data-selected:opacity-100" />
          </ListboxOption>

          {categories.map(cat => (
            <ListboxOption key={cat.value} value={cat.slug} className={option}>
              <span className="truncate group-data-selected:font-semibold group-data-selected:text-link">
                {cat.label}
              </span>
              <CheckIcon className="size-4 shrink-0 text-link opacity-0 group-data-selected:opacity-100" />
            </ListboxOption>
          ))}
        </ListboxOptions>
      </Listbox>
      <label htmlFor="plaza-search" className="sr-only">{t('Header.Search.Label')}</label>
      <input
        id="plaza-search"
        name="q"
        type="text"
        defaultValue={q}
        placeholder={t('Header.Search.Placeholder')}
        className="min-w-0 grow bg-transparent px-4 text-sm text-ink placeholder:text-faint focus:outline-none"
      />
      <button
        type="submit"
        aria-label={t('Header.Search.Submit')}
        className={clsx(
          'flex w-14 items-center justify-center bg-accent text-on-accent',
          'transition-colors hover:bg-accent-deep focus-visible:outline-offset-0',
        )}
      >
        <MagnifyingGlassIcon className="size-5" />
      </button>
    </form>
  )
}

const link = clsx(
  'flex items-center gap-2 whitespace-nowrap rounded-pz-sm px-2.5 py-1.5 cursor-pointer',
  'text-sm font-medium text-ink transition-colors hover:bg-sunk',
)

const Account = () => {
  const { t } = useTranslation()
  const { account, ready, signOut } = useAuth()
  const navigate = useNavigate()

  // How many shops are waiting on an answer. Asked once per session rather
  // than polled: an invitation is not urgent, and a badge that costs a request
  // every few seconds is a badge nobody agreed to pay for.
  const [pendingInvitations, setPendingInvitations] = useState(0)

  useEffect(() => {
    // No reset on the way out: signing out unmounts the menu entirely, so
    // there is nothing left holding a stale count. Setting state here instead
    // would be a synchronous setState in an effect body — a cascading render
    // to clear something nobody can see.
    if (!account) return

    let ignore = false
    members
      .invitations()
      .then(rows => { if (!ignore) setPendingInvitations(rows.length) })
      // Quiet on purpose: a failure here costs one missing badge, and a toast
      // about it would be the header complaining at somebody who did nothing.
      .catch(() => { if (!ignore) setPendingInvitations(0) })

    return () => { ignore = true }
  }, [account])

  const out = async () => {
    await signOut()
    navigate('/')
  }

  // Nothing is claimed about the visitor until the session check answers, so
  // the control does not flicker from "Sign in" to their name.
  if (!ready) return <span className={clsx(link, 'opacity-0')} aria-hidden>{t('Header.Account.SignIn')}</span>

  if (!account) {
    return (
      <NavLink to="/access" className={clsx(link, 'gap-2.5')}>
        <span className="flex size-9 items-center justify-center rounded-full bg-accent-tint text-accent">
          <UserIcon className="size-5" />
        </span>
        <span className="hidden text-left leading-tight lg:block">
          <span className="block text-xs text-muted">{t('Footer.Nav.Account')}</span>
          <span className="block text-sm font-semibold">{t('Header.Account.SignIn')}</span>
        </span>
      </NavLink>
    )
  }

  return (
    <Menu>
      <MenuButton className={clsx(link, 'gap-2.5')}>
        <Avatar account={account} size="sm" />
        <span className="hidden text-left leading-tight lg:block">
          <span className="block text-xs text-muted">{t('Header.Hello')}</span>
          <span className="flex max-w-32 items-center gap-1 text-sm font-semibold">
            <span className="truncate">{account.username}</span>
            <ChevronDownIcon className="size-3.5 shrink-0 text-faint" />
          </span>
        </span>
      </MenuButton>
      <MenuItems
        anchor="bottom end"
        transition
        className={clsx(panel, 'w-60 origin-top-right transition duration-150 ease-pz data-closed:scale-95 data-closed:opacity-0')}
      >
        <MenuItem>
          <Link to="/account" className={option}>
            {t('Header.Account.YourAccount')}
            {/* The one place the person is told, wherever they are in the app,
                that something is waiting on them. */}
            {!account.verified && (
              <span className="rounded-pz-sm bg-info px-1.5 py-0.5 text-[11px] font-semibold text-on-info">
                {t('Header.Account.ConfirmEmail')}
              </span>
            )}
          </Link>
        </MenuItem>
        <MenuItem>
          <Link to="/saved" className={option}>{t('Header.Account.Saved')}</Link>
        </MenuItem>
        <MenuItem>
          <Link to="/purchases" className={option}>{t('Header.Account.YourPurchases')}</Link>
        </MenuItem>
        <MenuItem>
          <Link to="/sales" className={option}>{t('Header.Account.YourSales')}</Link>
        </MenuItem>
        <MenuItem>
          <Link to="/questions" className={option}>{t('Header.Account.Questions')}</Link>
        </MenuItem>
        <MenuItem>
          <Link to="/visits" className={option}>{t('Visits.Title')}</Link>
        </MenuItem>
        <MenuItem>
          <Link to="/invitations" className={clsx(option, 'flex items-center justify-between gap-2')}>
            {t('Invitations.Title')}
            {/* Only when there is a reason to look. A badge reading zero is
                worse than no badge — it is a control that trained you to
                ignore it. */}
            {pendingInvitations > 0 && (
              <span className="rounded-full bg-alert px-1.5 py-0.5 text-[11px] font-semibold text-on-alert">
                {pendingInvitations}
              </span>
            )}
          </Link>
        </MenuItem>
        <MenuItem>
          <Link to="/listings" className={option}>{t('Header.Account.YourListings')}</Link>
        </MenuItem>
        <MenuItem>
          <Link to="/dashboard" className={option}>{t('Header.Account.YourShops')}</Link>
        </MenuItem>
        <MenuItem>
          <Link to="/sell/shop" className={option}>{t('Header.Account.RequestShop')}</Link>
        </MenuItem>
        <div className="my-1.5 h-px bg-line" />
        <MenuItem>
          <Link to="#" onClick={out} className={option}>{t('Header.Account.SignOut')}</Link>
        </MenuItem>
      </MenuItems>
    </Menu>
  )
}

// Tabs, not buttons: the three aisles are places, and the one you are in has a
// line under it the way an open tab does.
const secondary = ({ isActive }) =>
  clsx(
    'flex h-full items-center border-b-2 px-4 text-sm transition-colors',
    isActive
      ? 'border-accent font-semibold text-accent'
      : 'border-transparent font-medium text-ink/80 hover:text-accent',
  )

/**
 * A basket you cannot see is one you forget you filled.
 *
 * And a basket nobody can have is a control that only leads to a sign-in
 * screen. The rows live on the server now, so a signed-out visitor has none —
 * the button was offering to show them an empty page they had not asked for.
 * Hidden while the session is still being checked too, or it would appear and
 * then vanish for everyone who is not signed in.
 */
const Cart = () => {
  const { t } = useTranslation()
  const { count } = useCart()
  const { account, ready } = useAuth()

  if (!ready || !account) return null

  return (
    <NavLink
      to="/cart"
      className={clsx(link, 'relative gap-2.5')}
      aria-label={count ? t('Header.Cart.LabelWithCount', { count }) : t('Header.Cart.Label')}
    >
      <span className="relative">
        <ShoppingBagIcon className="size-6" />

        {count > 0 && (
          <span className="tabular absolute -top-1.5 -right-2 flex min-w-5 items-center justify-center rounded-full bg-info px-1 text-[11px] font-bold text-on-info">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </span>
      <span className="hidden text-sm font-semibold xl:block">{t('Header.Cart.Label')}</span>
    </NavLink>
  )
}

/**
 * ES / EN / PT, plain text rather than flags.
 *
 * A flag names a country, not a language, and Spanish alone is spoken across
 * a dozen of them — there is no single flag for it that does not quietly
 * privilege one country over the rest of the audience.
 */
const LanguageSwitcher = () => {
  const { t } = useTranslation()
  const { language, languages, setLanguage } = useLanguage()
  const current = languages.find(l => l.value === language)

  return (
    <Listbox value={language} onChange={setLanguage}>
      <ListboxButton
        aria-label={t('Header.Language.Label')}
        className="flex cursor-pointer items-center gap-1.5 rounded-pz-sm px-2 py-1 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white"
      >
        <GlobeAltIcon className="size-4" />
        {current?.value.toUpperCase()}
      </ListboxButton>

      <ListboxOptions
        anchor="bottom end"
        transition
        className={clsx(panel, 'w-36 origin-top-right transition duration-100 ease-out data-closed:scale-98 data-closed:opacity-0')}
      >
        {languages.map(l => (
          <ListboxOption key={l.value} value={l.value} className={option}>
            <span className="truncate group-data-selected:font-semibold group-data-selected:text-link">
              {l.label}
            </span>
            <CheckIcon className="size-4 shrink-0 text-link opacity-0 group-data-selected:opacity-100" />
          </ListboxOption>
        ))}
      </ListboxOptions>
    </Listbox>
  )
}

/**
 * Saved listings, beside the basket and shown on the same condition: somebody
 * who is not signed in has nothing saved, and a heart that leads to a sign-in
 * screen is a button that promises something it cannot give.
 */
const Saved = () => {
  const { t } = useTranslation()
  const { account, ready } = useAuth()

  if (!ready || !account) return null

  return (
    <NavLink to="/saved" className={clsx(link, 'gap-2.5')} aria-label={t('Header.Account.Saved')}>
      <HeartIcon className="size-6" />
      <span className="hidden text-sm font-semibold xl:block">{t('Header.Account.Saved')}</span>
    </NavLink>
  )
}

// The three aisles are separate trees, and a visitor browses one at a time, so
// the menu offers them one at a time rather than as a wall of every category
// Plaza has.
const AISLES = [
  { kind: 'good', label: 'Common.Products' },
  { kind: 'service', label: 'Common.Services' },
  { kind: 'property', label: 'Common.Properties' },
]

// Properties are browsed through their own filters, so a category there is a
// filter value rather than a route.
const hrefFor = (kind, slug) =>
  kind === 'property' ? `/properties?category=${slug}` : `/c/${slug}`

const MAX_CHILDREN = 6

/**
 * Every category, one click from anywhere.
 *
 * The search bar already scopes by category, but a shopper who does not know
 * what they are looking for does not search, they walk the aisles. A menu is
 * the aisles. It shows the children under each parent so that "Computadores"
 * is reachable without first deciding that it lives under "Tecnología".
 */
const Categories = () => {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { categories: raw } = useMeta()
  const [kind, setKind] = useState('good')

  const parents = withCategoryLabels(language, raw, kind)

  return (
    <Popover className="h-full">
      <PopoverButton
        className={clsx(
          'flex h-full cursor-pointer items-center gap-2 bg-accent px-5 text-sm font-semibold text-on-accent',
          'transition-colors hover:bg-accent-deep data-open:bg-accent-deep focus-visible:outline-offset-[-3px]',
        )}
      >
        <Bars3Icon className="size-5" />
        {t('Home.Categories.Label')}
      </PopoverButton>

      <PopoverPanel
        transition
        className="absolute inset-x-0 top-full z-50 border-b border-line bg-surface shadow-[0_24px_40px_-24px_hsl(var(--pz-shadow)/0.35)] transition duration-150 ease-out data-closed:-translate-y-1 data-closed:opacity-0"
      >
        {({ close }) => (
          <div className="shell grid gap-8 py-7 lg:grid-cols-[13rem_minmax(0,1fr)]">
            <ul className="flex gap-1 lg:flex-col" role="tablist" aria-label={t('Home.Categories.Label')}>
              {AISLES.map(aisle => (
                <li key={aisle.kind}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={kind === aisle.kind}
                    onClick={() => setKind(aisle.kind)}
                    className={clsx(
                      'w-full cursor-pointer rounded-pz-sm px-3.5 py-2.5 text-left text-sm transition-colors',
                      kind === aisle.kind
                        ? 'bg-accent-tint font-semibold text-accent'
                        : 'font-medium text-ink hover:bg-sunk',
                    )}
                  >
                    {t(aisle.label)}
                  </button>
                </li>
              ))}
            </ul>

            {parents.length === 0 ? (
              <p className="text-sm text-muted">{t('Header.Categories.Empty')}</p>
            ) : (
              <div className="columns-2 gap-x-8 md:columns-3 xl:columns-4">
                {parents.map(parent => (
                  <section key={parent.slug} className="mb-6 break-inside-avoid">
                    <h3 className="font-sans text-sm font-semibold text-ink">
                      <Link
                        to={hrefFor(kind, parent.slug)}
                        onClick={() => close()}
                        className="transition-colors hover:text-accent"
                      >
                        {parent.label}
                      </Link>
                    </h3>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {parent.children.slice(0, MAX_CHILDREN).map(child => (
                        <li key={child.slug}>
                          <Link
                            to={hrefFor(kind, child.slug)}
                            onClick={() => close()}
                            className="text-[13px] text-muted transition-colors hover:text-accent"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                      {parent.children.length > MAX_CHILDREN && (
                        <li>
                          <Link
                            to={hrefFor(kind, parent.slug)}
                            onClick={() => close()}
                            className="text-[13px] font-medium text-link hover:underline"
                          >
                            {t('Header.Categories.SeeAll')}
                          </Link>
                        </li>
                      )}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </div>
        )}
      </PopoverPanel>
    </Popover>
  )
}

const utility = 'rounded-pz-sm px-2 py-1 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white'

/**
 * Three bars, each with one job.
 *
 * The thin dark one is for what is about Plaza rather than about shopping: the
 * directory of businesses, selling, the language. The white one is the work:
 * where am I, what am I looking for, who am I, what have I picked. The last is
 * where to walk, with every category behind a single button.
 *
 * Only the lower two stay on screen as the page scrolls. The dark bar carries
 * nothing anyone needs mid-page, and keeping it fixed would give it a share of
 * a phone's height for no return. It stays on phones, tagline aside, because
 * the language switch and the way to sell live there and nowhere else.
 */
const Header = () => {
  const { t } = useTranslation()

  return (
    <>
      <div className="bg-accent-deep text-white">
        <div className="shell flex h-9 items-center justify-between gap-6">
          <p className="hidden text-xs text-white/80 sm:block">{t('Header.Utility.Tagline')}</p>

          <nav aria-label={t('Header.Utility.Label')} className="ml-auto flex items-center gap-1">
            <NavLink to="/shops" className={utility}>{t('Header.Nav.Shops')}</NavLink>
            <NavLink to="/sell" className={utility}>{t('Common.SellOnPlaza')}</NavLink>
            <span aria-hidden className="mx-1.5 h-3.5 w-px bg-white/25" />
            <LanguageSwitcher />
          </nav>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
          <Wordmark />

          <div className="order-3 w-full sm:order-0 sm:w-auto sm:max-w-3xl sm:grow">
            <Search />
          </div>

          <div className="flex items-center gap-1">
            <Account />
            <Saved />
            <Cart />
          </div>
        </div>

        <nav aria-label={t('Header.Nav.Sections')} className="border-t border-line">
          <div className="shell flex h-11 items-stretch">
            <Categories />

            {/* The three aisles, beside the menu that lists their contents.
                `end` on the first, or every route would light it up. */}
            <ul className="flex items-stretch overflow-x-auto [&::-webkit-scrollbar]:hidden">
              <li className="flex">
                <NavLink to="/" end className={secondary}>{t('Common.Products')}</NavLink>
              </li>
              <li className="flex">
                <NavLink to="/services" className={secondary}>{t('Common.Services')}</NavLink>
              </li>
              <li className="flex">
                <NavLink to="/properties" className={secondary}>{t('Common.Properties')}</NavLink>
              </li>
            </ul>
          </div>
        </nav>
      </header>
    </>
  )
}

export default Header
