import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { XMarkIcon } from '@heroicons/react/20/solid'
import AisleBanner from '../../shared/AisleBanner'
import ShopCard from '../../shared/ShopCard'
import { Button } from '../../ui'
import { useMeta } from '../../../context/meta'
import shops from '../../../services/shops.services'
import { useResource } from '../../../hooks/useResource'

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'

/**
 * The directory of shops.
 *
 * This used to be the home page, back when shops were all Plaza had. The front
 * page is merchandise now and this is a directory you go to on purpose, which
 * is the right weight for it: a shop is a brand a few sellers trade under, not
 * the thing a shopper came for.
 */
const Skeleton = () => (
  <div className={GRID} aria-hidden>
    {Array.from({ length: 10 }, (_, i) => (
      <div key={i} className="overflow-hidden rounded-pz border border-line bg-surface">
        <div className="aspect-4/3 animate-pulse bg-sunk" />
        <div className="flex flex-col gap-2 border-t border-line p-3">
          <div className="h-3.5 w-4/5 animate-pulse rounded-full bg-sunk" />
          <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-sunk" />
        </div>
      </div>
    ))}
  </div>
)

const Shops = () => {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const q = params.get('q')?.trim() || undefined
  const { cities } = useMeta()

  const load = useCallback(() => shops.browse({ q }), [q])
  const { data, loading } = useResource(load, q ?? '')
  const list = data ?? []

  const labelFor = (source, value) => source.find(item => item.value === value)?.label

  return (
    <>
      <AisleBanner
        title={q ? t('Shops.MatchingQuery', { query: q }) : t('Shops.OnPlaza')}
        body={t('Shops.Intro')}
        action={q ? (
          <Link
            to="/shops"
            className="flex items-center gap-1.5 rounded-pz-sm border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:border-ink"
          >
            <XMarkIcon className="size-4" />
            {t('Shops.ClearSearch')}
          </Link>
        ) : (
          <Button.Action as={Link} to="/sell/shop" variant="outline" color="neutral">
            {t('Header.Account.RequestShop')}
          </Button.Action>
        )}
      />

    <div className="shell py-8 sm:py-10">
      {!loading && list.length > 0 && (
        <p className="tabular mb-5 text-sm font-medium text-ink">{t('Shops.Count', { count: list.length })}</p>
      )}

      {loading ? (
        <Skeleton />
      ) : list.length === 0 ? (
        <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
          <h2 className="font-display text-xl font-semibold text-ink">
            {q ? t('Shops.NoneUnderName') : t('Shops.NoneYet')}
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            {q ? t('Common.NoMatch', { query: q }) : t('Shops.Optional')}
          </p>
          <Button.Action as={Link} to="/sell" size="sm" className="mt-1">{t('Common.SellOnPlaza')}</Button.Action>
        </div>
      ) : (
        <div className={GRID}>
          {list.map((shop, i) => (
            <ShopCard
              key={shop.id}
              shop={shop}
              index={i}
              cityLabel={labelFor(cities, shop.cityId)}
            />
          ))}
        </div>
      )}
    </div>
    </>
  )
}

export default Shops
