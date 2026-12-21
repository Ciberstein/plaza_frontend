import { createElement, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { XMarkIcon } from '@heroicons/react/20/solid'
import { ChatBubbleLeftRightIcon, ShieldCheckIcon, StarIcon } from '@heroicons/react/24/outline'
import ListingCard from '../../shared/ListingCard'
import { Button } from '../../ui'
import { useLanguage } from '../../../context/language'
import { useMeta } from '../../../context/meta'
import products from '../../../services/products.services'
import { useResource } from '../../../hooks/useResource'
import { withCategoryLabels } from '../../../utils/vocabulary'

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'

/**
 * Placeholders the shape of the cards, so the grid does not jump when the
 * answer arrives. The proportions are the card's, not a generic block: a
 * skeleton that settles into a different shape is worse than no skeleton.
 */
const Skeleton = () => (
  <div className={GRID} aria-hidden>
    {Array.from({ length: 10 }, (_, i) => (
      <div key={i} className="overflow-hidden rounded-pz border border-line bg-surface">
        <div className="aspect-square animate-pulse bg-sunk" />
        <div className="flex flex-col gap-2 p-3">
          <div className="h-4 w-24 animate-pulse rounded-full bg-sunk" />
          <div className="h-3 w-4/5 animate-pulse rounded-full bg-sunk" />
        </div>
      </div>
    ))}
  </div>
)

/**
 * The first screen, built from what is actually for sale.
 *
 * The right-hand mosaic is the newest listings with photographs, not an
 * illustration: a marketplace's best hero is its own stock, and it is never out
 * of date. With fewer than three photographs it would look like a mistake
 * rather than a shop window, so it steps aside and the headline takes the row.
 */
const Hero = ({ shots }) => {
  const { t } = useTranslation()
  const showcase = shots.length >= 3

  return (
    <section className="border-b border-line bg-accent-tint">
      <div
        className={
          'shell grid items-center gap-8 py-10 sm:py-12 ' +
          (showcase ? 'lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14' : '')
        }
      >
        <div>
          <h1 className="max-w-[14ch] font-display text-4xl leading-[1.05] font-extrabold tracking-[-0.035em] text-ink sm:text-5xl lg:text-[3.5rem]">
            {t('Home.Hero.Title')}
          </h1>
          <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-muted">
            {t('Home.Hero.Body')}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button.Action as="a" href="#listings" size="lg">
              {t('Home.Hero.Explore')}
            </Button.Action>
            <Button.Action as={Link} to="/sell" size="lg" variant="outline" color="neutral">
              {t('Common.SellOnPlaza')}
            </Button.Action>
          </div>
        </div>

        {showcase && (
          <ul className="grid aspect-[3/2] grid-cols-4 grid-rows-2 gap-2.5 sm:gap-3">
            {shots.slice(0, 5).map((product, i) => (
              <li key={product.id} className={i === 0 ? 'col-span-2 row-span-2' : 'col-span-1 row-span-1'}>
                <Link
                  to={`/p/${product.id}`}
                  className="group block size-full overflow-hidden rounded-pz border border-line bg-sunk"
                >
                  <img
                    src={product.cover ?? product.images?.[0]?.url}
                    alt={product.title}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    className="size-full object-cover transition-transform duration-500 ease-pz group-hover:scale-[1.04]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/**
 * Top-level categories as a row to flick through.
 *
 * A scroll-snap rail rather than a wrapped grid: a marketplace has as many
 * categories as it has sellers' imaginations, and a row that wraps onto four
 * lines pushes the merchandise off the first screen.
 */
const CategoryRail = ({ categories }) => {
  const { t } = useTranslation()
  if (!categories.length) return null

  return (
    <nav aria-label={t('Home.Categories.Label')} className="border-b border-line bg-surface">
      <ul className="shell flex snap-x scroll-px-4 gap-2 overflow-x-auto md:scroll-px-6 py-3.5 [&::-webkit-scrollbar]:hidden">
        {categories.map(category => (
          <li key={category.slug} className="snap-start">
            <Link
              to={`/c/${category.slug}`}
              className="block rounded-full border border-line-strong px-4 py-2 text-sm font-medium whitespace-nowrap text-ink transition-colors hover:border-accent hover:bg-accent-tint hover:text-accent"
            >
              {category.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/**
 * What the platform already does for a buyer, said once, plainly.
 *
 * Each line is a rule the system enforces, not a promise: questions live on the
 * listing, a rating needs a delivered order, a shop is reviewed before it
 * opens. Nothing here is a number or a badge that somebody would have to keep
 * true by hand.
 */
const Trust = () => {
  const { t } = useTranslation()

  const rows = [
    { icon: <ChatBubbleLeftRightIcon className="size-5" />, title: t('Home.Trust.Ask.Title'), body: t('Home.Trust.Ask.Body') },
    { icon: <StarIcon className="size-5" />, title: t('Home.Trust.Rated.Title'), body: t('Home.Trust.Rated.Body') },
    { icon: <ShieldCheckIcon className="size-5" />, title: t('Home.Trust.Reviewed.Title'), body: t('Home.Trust.Reviewed.Body') },
  ]

  return (
    <section className="shell mt-16">
      <div className="grid gap-8 border-t border-line pt-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
      <h2 className="max-w-[16ch] font-display text-3xl leading-tight font-bold tracking-tight text-ink">
        {t('Home.Trust.Title')}
      </h2>

      <ul className="divide-y divide-line">
        {rows.map(({ icon, title, body }) => (
          <li key={title} className="flex gap-4 py-5 first:pt-0 last:pb-0">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-pz-sm bg-accent-tint text-accent">
              {icon}
            </span>
            <div>
              <h3 className="font-sans text-base font-semibold text-ink">{title}</h3>
              <p className="mt-1 max-w-[56ch] text-sm leading-relaxed text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ul>
      </div>
    </section>
  )
}

/**
 * The square itself: what is for sale.
 *
 * It listed shops until there was anything else to list. A directory is what a
 * marketplace shows when it has no merchandise, and showing one to a shopper
 * who arrived to buy something is asking them to do the work of finding the
 * goods themselves. The shops moved to /shops, where you go on purpose.
 */
const Home = ({ kind = 'good' }) => {
  const { t } = useTranslation()
  const { category } = useParams()
  const [params] = useSearchParams()
  const q = params.get('q')?.trim() || undefined
  const { language } = useLanguage()
  const { categories: rawCategories } = useMeta()
  const categories = withCategoryLabels(language, rawCategories)

  // A category slug is unique across both trees, so the aisle a filtered page
  // belongs to is a fact about the category rather than something the route has
  // to repeat. Unfiltered, it is whatever the route said.
  const open = categories.find(c => c.slug === category)
  const aisle = open?.kind ?? kind
  const isService = aisle === 'service'
  const isProperty = aisle === 'property'

  // The key carries all three, so switching aisle or category while a search is
  // open refetches rather than showing the last answer under the new heading.
  const load = useCallback(
    () => products.browse({ q, category, kind: aisle }),
    [q, category, aisle],
  )
  const { data, loading } = useResource(load, `${aisle}|${category ?? ''}|${q ?? ''}`)
  const list = data ?? []
  const total = list.length

  const filtered = Boolean(category || q)
  const categoryLabel = open?.label

  // The storefront shows only on the plain front page of the goods aisle. A
  // search or a category is somebody who already knows what they want, and a
  // hero between them and the results is a toll booth.
  const storefront = !filtered && aisle === 'good'
  const shots = list.filter(product => product.cover || product.images?.length)
  // Copied down to the two fields the rail reads, so what is handed to it
  // shares nothing with the list the aisle was worked out from.
  const rail = withCategoryLabels(language, rawCategories, 'good')
    .map(({ slug, label }) => ({ slug, label }))

  const heading = q
    ? t('Home.ResultsFor', { query: q })
    : categoryLabel ?? category ?? (isService ? t('Services.Title') : t('Home.EverythingForSale'))

  
  return (
    <>
      {storefront && <Hero shots={shots} />}
      {storefront && <CategoryRail categories={rail} />}

    <div id="listings" className="shell scroll-mt-32 py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          {createElement(storefront ? 'h2' : 'h1', { className: 'font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl' }, heading)}
          {!loading && total > 0 && (
            <p className="tabular mt-1 text-sm text-muted">{t('Home.Count', { count: total })}</p>
          )}
        </div>

        {filtered && (
          <Link
            to={isProperty ? '/properties' : isService ? '/services' : '/'}
            className="flex items-center gap-1.5 rounded-pz-sm border border-line-strong px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <XMarkIcon className="size-4" />
            {t('Home.ClearFilters')}
          </Link>
        )}
      </div>

      {loading ? (
        <Skeleton />
      ) : list.length === 0 ? (
        <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
          <h2 className="font-display text-xl font-semibold text-ink">
            {q
              ? t('Home.NothingUnderName')
              : isService && !category
                ? t('Services.Empty.Title')
                : t('Home.EmptyAisle')}
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            {q
              ? t('Common.NoMatch', { query: q })
              : category
                ? t('Home.EmptyAisleWithCategory')
                : isService
                  ? t('Services.Empty.Body')
                  : t('Home.EmptyAisleGeneral')}
          </p>
          <Button.Action as={Link} to="/sell" size="sm" className="mt-1">
            {isService ? t('Services.Offer') : t('Common.SellOnPlaza')}
          </Button.Action>
        </div>
      ) : (
        <div className={GRID}>
          {list.map((product, i) => (
            <ListingCard key={product.id} product={product} index={i} />
          ))}
        </div>
      )}
    </div>

      {storefront && <Trust />}
    </>
  )
}

export default Home
