import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MapPinIcon, PhotoIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'
import { Avatar, Button, Confirm, ShopLogo } from '../../ui'
import { Score } from '../../ui/Stars'
import Questions from '../../shared/Questions'
import Reviews from '../../shared/Reviews'
import PropertySpecs from '../../shared/PropertySpecs'
import VisitRequest from '../../shared/VisitRequest'
import { useAuth } from '../../../context/auth'
import { useCart } from '../../../context/cart'
import { useMeta } from '../../../context/meta'
import { notify } from '../../../utils/notify'
import orders from '../../../services/orders.services'
import products from '../../../services/products.services'
import { useResource } from '../../../hooks/useResource'
import { formatRate, withHandoverLabels } from '../../../utils/vocabulary'

// The database value, mapped to the translation key that says it in the
// shopper's words. "like_new" is what the column holds; nobody reads that.
const CONDITION_KEY = {
  new: 'New',
  like_new: 'LikeNew',
  good: 'Good',
  acceptable: 'Acceptable',
  for_parts: 'ForParts',
}

/**
 * The photographs, one large and the rest as a strip.
 *
 * Clicking a thumbnail swaps the large one rather than opening a lightbox: on a
 * marketplace the photographs are evidence, and the fastest way to compare two
 * of them is to put them in the same frame one after the other.
 */
const Gallery = ({ images, title }) => {
  const { t } = useTranslation()
  const [active, setActive] = useState(0)
  const current = images[active]

  if (!current) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-pz border border-line bg-sunk text-faint">
        <PhotoIcon className="size-10" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <img
        src={current.url}
        alt={title}
        className="aspect-square w-full rounded-pz border border-line bg-surface object-cover"
      />

      {images.length > 1 && (
        <ul className="grid grid-cols-5 gap-2">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={t('Product.Gallery.PhotoOf', { n: index + 1, total: images.length })}
                aria-current={index === active}
                className={clsx(
                  'block w-full cursor-pointer overflow-hidden rounded-pz-sm border transition-colors',
                  index === active ? 'border-accent' : 'border-line hover:border-line-strong',
                )}
              >
                <img src={image.url} alt="" className="aspect-square w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Who is selling it: a shop, or a person. Never both. */
const Seller = ({ product }) => {
  const { t } = useTranslation()

  if (product.shop) {
    return (
      <Link
        to={`/s/${product.shop.slug}`}
        className="flex items-center gap-3 rounded-pz border border-line p-3 transition-colors hover:border-line-strong"
      >
        <ShopLogo shop={product.shop} size="sm" />
        <span className="min-w-0">
          <span className="block truncate font-medium text-ink">{product.shop.name}</span>
          <span className="block text-xs text-muted">{t('Product.Seller.VisitShop')}</span>
        </span>
      </Link>
    )
  }

  return (
    <div className="flex items-center gap-3 rounded-pz border border-line p-3">
      <Avatar account={product.seller} size="sm" />
      <span className="min-w-0">
        <span className="block truncate font-medium text-ink">{product.seller?.username}</span>
        {product.seller?.rating?.count > 0 ? (
          <Score
            average={product.seller.rating.average}
            count={product.seller.rating.count}
            size="sm"
            className="mt-0.5"
          />
        ) : (
          <span className="block text-xs text-muted">{t('Ratings.Seller.New')}</span>
        )}
      </span>
    </div>
  )
}

/**
 * A description that folds itself when it is long.
 *
 * Whether to offer the button is measured, not counted: a wall of six hundred
 * characters and six hundred characters of short lines occupy very different
 * amounts of screen, and a character threshold gets one of the two wrong. The
 * clamp does the folding, and the only question left is whether it clamped
 * anything.
 */
const Description = ({ text }) => {
  const { t } = useTranslation()
  const ref = useRef(null)
  const [open, setOpen] = useState(false)
  const [clipped, setClipped] = useState(false)

  useEffect(() => {
    const node = ref.current
    // Nothing to measure once it is open: unclamped, the text always fits
    // itself, and asking again would answer "no" and take the button away.
    if (!node || open) return

    const watch = new ResizeObserver(() =>
      setClipped(node.scrollHeight > node.clientHeight + 1),
    )

    watch.observe(node)
    return () => watch.disconnect()
  }, [open, text])

  return (
    <>
      <p
        ref={ref}
        className={clsx(
          'text-[15px] leading-relaxed whitespace-pre-line text-muted',
          !open && 'line-clamp-6',
        )}
      >
        {text}
      </p>

      {clipped && (
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="mt-3 cursor-pointer text-sm font-medium text-link hover:underline"
        >
          {open ? t('Product.Description.ReadLess') : t('Product.Description.ReadMore')}
        </button>
      )}
    </>
  )
}

/**
 * The two ways to buy, which are the same order arrived at differently.
 *
 * Buying now does not touch the basket. Someone who wanted one thing and got a
 * basket badge for their trouble has been given homework, and a handmade item
 * is usually bought one at a time.
 */
const Buy = ({ product }) => {
  const { t } = useTranslation()
  const { account, ready } = useAuth()
  const { add } = useCart()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)

  // Both sides can be undefined, and in JavaScript that compares equal. Without
  // the guard a signed-out visitor was told this was their own listing, which
  // is checked before the sign-in branch and so won the screen.
  const mine = Boolean(account?.id) && account.id === product.seller?.id
  const paused = product.status === 'paused'
  const isService = product.kind === 'service'
  const isProperty = product.kind === 'property'
  // Somebody's time never runs out on a shelf, and neither does a building. A
  // service is available until its provider says otherwise and a property
  // until its owner does, which is what pausing is for.
  const gone = !isService && !isProperty && product.stock < 1

  if (!ready) return <div className="h-11" aria-hidden />

  if (mine) {
    return (
      <p className="rounded-pz border border-line bg-sunk px-4 py-3 text-sm text-muted">
        {isProperty
          ? t('Visit.Own')
          : isService ? t('Product.Service.YourListing') : t('Product.Buy.YourListing')}
      </p>
    )
  }

  // Before the stock check and before the sign-in prompt: a paused listing is
  // not a thing to sign in for, and the reason it cannot be bought is this one
  // and not whatever is on the shelf.
  if (paused) {
    return (
      <p className="rounded-pz border border-line border-l-[3px] border-l-info bg-sunk px-4 py-3 text-sm text-ink">
        <span className="font-medium">{t('Product.Buy.PausedTitle')}</span>{' '}
        <span className="text-muted">
          {isService ? t('Product.Service.Paused') : t('Product.Buy.PausedBody')}
        </span>
      </p>
    )
  }

  if (gone) {
    return (
      <p className="rounded-pz border border-line bg-sunk px-4 py-3 text-sm text-muted">
        {t('Product.Buy.NoneLeft')}
      </p>
    )
  }

  // Signing in is the only thing in the way, so it is the only thing offered.
  if (!account) {
    return (
      <Button.Action
        as={Link}
        to="/access"
        state={{ from: `/p/${product.id}` }}
        size="lg"
        full
      >
        {isProperty
          ? t('Visit.SignIn')
          : isService ? t('Product.Service.SignInToRequest') : t('Product.Buy.SignInToBuy')}
      </Button.Action>
    )
  }

  // A property is never bought here. It is asked about, the owner answers, and
  // that answer is what puts the two of them in touch — so this is the whole
  // of the call to action, with no basket and no confirm-and-pay behind it.
  if (isProperty) return <VisitRequest product={product} />

  const buyNow = async () => {
    setAsking(false)
    setBusy(true)
    try {
      const order = await orders.place([{ productId: product.id, quantity: 1 }])
      notify(isService ? t('Product.Service.Requested') : t('Product.Buy.Placed'), 'success')
      navigate(`/purchases#order-${order.id}`)
    } catch {
      // Reported by the interceptor, which names what ran out.
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button.Action size="lg" full loading={busy} onClick={() => setAsking(true)}>
        {isService ? t('Product.Service.Request') : t('Product.Buy.Now')}
      </Button.Action>

      {/* Asked before the order, not explained after it. What changes at the
          moment the seller accepts is the one thing a buyer cannot discover on
          their own, and by then it is too late to matter. */}
      <Confirm
        open={asking}
        title={isService ? t('Product.Service.ConfirmTitle') : t('Product.Buy.ConfirmTitle')}
        body={isService ? t('Product.Service.ConfirmBody') : t('Product.Buy.ConfirmBody')}
        confirmLabel={isService ? t('Product.Service.ConfirmLabel') : t('Product.Buy.ConfirmLabel')}
        confirmColor="primary"
        loading={busy}
        onConfirm={buyNow}
        onCancel={() => setAsking(false)}
      />

      {/* No basket for a service. A basket is for things that get packed
          together and carried away; this is an arrangement with one person
          about their time. */}
      {!isService && (
        <Button.Action
          variant="soft" size="lg" full disabled={busy}
          // The context reports the outcome, success or refusal. Saying so here
          // too would announce a success the request had not had yet.
          onClick={() => add(product.id)}
        >
          {t('Product.Buy.AddToCart')}
        </Button.Action>
      )}
    </div>
  )
}

const Product = () => {
  const { t } = useTranslation()
  const { id } = useParams()
  const { cities, delivery: rawDelivery, serviceDelivery: rawServiceDelivery } = useMeta()

  const load = useCallback(() => products.read(id), [id])
  const { data: product, error, loading } = useResource(load, id)

  if (loading) {
    return (
      <div className="shell grid gap-8 py-8 sm:py-10 lg:grid-cols-2" aria-hidden>
        <div className="aspect-square w-full animate-pulse rounded-pz bg-sunk" />
        <div className="flex flex-col gap-4 pt-2">
          <div className="h-8 w-40 animate-pulse rounded-full bg-sunk" />
          <div className="h-5 w-3/4 animate-pulse rounded-full bg-sunk" />
          <div className="h-24 w-full animate-pulse rounded-pz bg-sunk" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="shell py-8 sm:py-10">
        <div className="panel mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center">
          <h1 className="font-display text-xl font-semibold text-ink">{t('Product.NotFound.Title')}</h1>
          <p className="text-sm leading-relaxed text-muted">
            {t('Product.NotFound.Body')}
          </p>
          <Button.Action as={Link} to="/" variant="outline" color="neutral" size="sm">
            {t('Common.BackToPlaza')}
          </Button.Action>
        </div>
      </div>
    )
  }

  const city = cities.find(c => c.value === product.cityId)
  const isService = product.kind === 'service'
  const isProperty = product.kind === 'property'

  const ways = withHandoverLabels(
    t,
    product.kind,
    (isService ? rawServiceDelivery : rawDelivery)
      .filter(option => product.delivery?.includes(option.value)),
  )

  return (
    <div className="shell py-8 sm:py-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
        <Gallery images={product.images ?? []} title={product.title} />

        {/* Sticky on a wide screen: the photographs are long, the decision is not,
            and the button should still be in reach when the last one is on
            screen. Offset by the two rows of the header. */}
        <div className="flex flex-col gap-5 lg:sticky lg:top-36 lg:self-start">
          <div>
            {product.condition && !isService && !isProperty && (
              <span className="text-sm text-muted">{t(`Product.Condition.${CONDITION_KEY[product.condition]}`)}</span>
            )}

            <h1 className="mt-1 font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
              {product.title}
            </h1>

            {/* Beside the title, because it is the other half of what somebody
                is weighing up. Absent until anybody has rated it: five empty
                stars read as a bad score rather than as no score. */}
            {product.rating?.count > 0 && (
              <Score
                average={product.rating.average}
                count={product.rating.count}
                className="mt-3"
              />
            )}
          </div>

          {/* The decision: price, what is left, and the way to act on it, in
              one bordered box so none of the three can be missed on the way to
              the others. A rate carries its unit, because "$45.000" is
              unreadable when it could mean an hour or a week. */}
          <div className="panel flex flex-col gap-5 p-5 sm:p-6">
            <div>
              <p className="tabular font-display text-4xl leading-none font-semibold tracking-tight text-ink">
                {formatRate(t, product)}
              </p>

              {/* Nothing is on a shelf, so nothing is said about one. */}
              {!isService && !isProperty && (
                <p className="mt-2.5 text-sm text-muted">
                  {product.stock > 0
                    ? t('Product.Stock.Available', { count: product.stock })
                    : t('Product.Stock.NoneLeft')}
                </p>
              )}
            </div>

            <Buy product={product} />
          </div>


          <Seller product={product} />

          {ways.length > 0 && (
            <section>
              <h2 className="font-display text-base font-semibold text-ink">
                {isService ? t('Product.Service.WhereTitle') : t('Product.DeliveryOptionsTitle')}
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {ways.map(way => (
                  <li key={way.value} className="text-sm text-ink">
                    {way.label}
                    <span className="block text-xs text-muted">{way.subtitle}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* A property says where it is in its own section, with as much of
              the street as its owner chose to show. Repeating the city here
              would print the same town twice, three lines apart. */}
          {city && !isProperty && (
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <MapPinIcon className="size-4 shrink-0 text-faint" />
              {city.label}
              {city.subtitle && `, ${city.subtitle}`}
            </p>
          )}

        </div>
      </div>

      {/* The numbers before the prose. Somebody weighing three flats reads
          the same eight rows in three tabs and only reads the description of
          whichever one survives that. */}
      {isProperty && (
        <div className="mt-10 border-t border-line pt-8">
          <PropertySpecs product={product} />
        </div>
      )}

      {product.description && (
        <section className="mt-10 border-t border-line pt-8">
          <h2 className="font-display text-lg font-semibold text-ink">{t('Product.DescriptionTitle')}</h2>
          <div className="mt-4">
            <Description text={product.description} />
          </div>
        </section>
      )}

      {/* Evidence first, then questions: a review is what somebody who
          already bought it will tell you, and a question is what you ask when
          neither the description nor the reviews answered it.

          A property has neither and never will: a review requires a delivered
          suborder, and nothing about a flat is delivered through Plaza. The
          section is left out rather than shown permanently empty, which would
          read as nobody having liked it. */}
      {!isProperty && <Reviews product={product} />}

      <Questions product={product} />
    </div>
  )
}

export default Product
