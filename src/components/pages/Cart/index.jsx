import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { MinusIcon, PlusIcon } from '@heroicons/react/20/solid'
import { PhotoIcon, ShoppingBagIcon } from '@heroicons/react/24/outline'
import { Button, Confirm } from '../../ui'
import { useCart } from '../../../context/cart'
import { formatMoney } from '../../../utils/money'
import { notify } from '../../../utils/notify'
import cart from '../../../services/cart.services'
import orders from '../../../services/orders.services'
import { useResource } from '../../../hooks/useResource'

/**
 * The basket.
 *
 * The server owns it, so this page asks and then does as it is told. It does
 * not decide what may stay: a listing its seller paused is deleted server-side
 * on read, and this simply gets a shorter list back and says how much shorter.
 */
const Cart = () => {
  const { t } = useTranslation()
  const { refresh } = useCart()
  const navigate = useNavigate()

  const [round, setRound] = useState(0)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)

  // The round is bumped after every change, which is what asks the hook to
  // fetch again. Amounts and totals are the server's answer, never a guess made
  // here and reconciled later.
  const load = useCallback(() => cart.list(), [])
  const { data, loading } = useResource(load, String(round))

  const items = data?.items ?? []
  const removed = data?.removed ?? 0

  const again = async () => {
    setRound(n => n + 1)
    await refresh()
  }

  const change = async (productId, quantity) => {
    setBusy(true)
    try {
      await cart.setQuantity(productId, quantity)
      await again()
    } catch {
      // Reported by the interceptor, which names the amount left.
    } finally {
      setBusy(false)
    }
  }

  const drop = async (productId) => {
    setBusy(true)
    try {
      await cart.remove(productId)
      await again()
    } catch {
      // Reported by the interceptor.
    } finally {
      setBusy(false)
    }
  }

  const place = async () => {
    setAsking(false)
    setBusy(true)
    try {
      const order = await orders.place(
        items.map(line => ({ productId: line.productId, quantity: line.quantity })),
      )
      // Emptied on the server as part of placing it, so this only catches up.
      await again()
      notify(t('Cart.PlacedAll'), 'success')
      navigate(`/purchases#order-${order.id}`)
    } catch {
      // Reported by the interceptor, which names whatever ran out.
    } finally {
      setBusy(false)
    }
  }

  const total = items.reduce(
    (sum, line) => sum + Number(line.product.price) * line.quantity,
    0,
  )
  const currency = items[0]?.product?.currency ?? 'COP'
  const overStock = items.filter(line => line.quantity > line.product.stock)

  // One block per seller, in the order the first of their things was added.
  // That is how the order will be split once it is placed, so the basket shows
  // the shape of the agreement before anybody commits to it.
  const groups = []
  for (const line of items) {
    const who = line.product.shop
      ? { key: `shop:${line.product.shop.slug ?? line.product.shop.name}`, name: line.product.shop.name }
      : { key: `seller:${line.product.seller?.id}`, name: line.product.seller?.username }
    const found = groups.find(g => g.key === who.key)
    if (found) found.lines.push(line)
    else groups.push({ ...who, lines: [line] })
  }

  if (loading) {
    return (
      <div className="shell py-8 sm:py-10" aria-hidden>
        <div className="h-9 w-40 animate-pulse rounded-full bg-sunk" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="panel h-72 animate-pulse" />
          <div className="panel h-64 animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="shell py-8 sm:py-10">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          {t('Cart.Title')}
        </h1>
        {items.length > 0 && (
          <p className="tabular text-sm text-muted">
            {t('Cart.Summary.Listings', { count: items.length })}
          </p>
        )}
      </div>

      {/* Said, not silently done. A basket shorter than you left it has to
          explain itself, or the site looks like it lost something. */}
      {removed > 0 && (
        <p className="mt-6 rounded-pz border border-line border-l-[3px] border-l-info bg-surface px-4 py-3 text-sm text-ink">
          {t('Cart.Removed', { count: removed })}
        </p>
      )}

      {items.length === 0 ? (
        <div className="panel mt-8 flex flex-col items-center gap-4 px-6 py-20 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent-tint text-accent">
            <ShoppingBagIcon className="size-7" />
          </span>
          <h2 className="font-display text-xl font-semibold text-ink">{t('Cart.Empty.Title')}</h2>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            {t('Cart.Empty.Body')}
          </p>
          <Button.Action as={Link} to="/" className="mt-1">{t('Cart.Empty.Browse')}</Button.Action>
        </div>
      ) : (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-4">
            {groups.map(group => (
              <section key={group.key} className="panel overflow-hidden">
                <h2 className="border-b border-line bg-sunk px-5 py-3 font-sans text-[13px] font-semibold text-ink">
                  {group.name}
                </h2>

                <ul className="divide-y divide-line">
                  {group.lines.map(({ productId, quantity, product }) => (
                    <li key={productId} className="flex flex-wrap items-start gap-x-5 gap-y-4 p-5">
                      <Link to={`/p/${productId}`} className="shrink-0">
                        {product.cover ? (
                          <img
                            src={product.cover}
                            alt=""
                            className="size-24 rounded-pz-sm border border-line object-cover"
                          />
                        ) : (
                          <span className="flex size-24 items-center justify-center rounded-pz-sm bg-sunk text-faint">
                            <PhotoIcon className="size-7" />
                          </span>
                        )}
                      </Link>

                      <div className="min-w-0 grow basis-48">
                        <Link
                          to={`/p/${productId}`}
                          className="line-clamp-2 text-[15px] leading-snug font-medium text-ink hover:underline"
                        >
                          {product.title}
                        </Link>
                        <p className="tabular mt-1 text-sm text-muted">
                          {formatMoney(product.price, product.currency)}
                        </p>
                        {quantity > product.stock && (
                          <p className="mt-1 text-sm font-medium text-alert">
                            {t('Cart.OnlyLeft', { count: product.stock })}
                          </p>
                        )}

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => drop(productId)}
                          className="mt-3 cursor-pointer text-[13px] font-medium text-muted transition-colors hover:text-alert disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {t('Cart.RemoveFromCart')}
                        </button>
                      </div>

                      <div className="flex flex-col items-end gap-3">
                        <p className="tabular font-display text-xl leading-none font-semibold tracking-tight text-ink">
                          {formatMoney(Number(product.price) * quantity, product.currency)}
                        </p>

                        <div className="flex items-center rounded-pz-sm border border-line-strong">
                          <Button.Icon
                            size="sm" disabled={busy} aria-label={t('Cart.OneFewer')}
                            onClick={() => change(productId, quantity - 1)}
                          >
                            <MinusIcon className="size-4" />
                          </Button.Icon>
                          <span className="tabular w-8 text-center text-sm font-medium text-ink">
                            {quantity}
                          </span>
                          <Button.Icon
                            size="sm" aria-label={t('Cart.OneMore')}
                            disabled={busy || quantity >= product.stock}
                            onClick={() => change(productId, quantity + 1)}
                          >
                            <PlusIcon className="size-4" />
                          </Button.Icon>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Fixed beside the list on a wide screen, so the total and the
              button are never further away than the last line you changed. */}
          <aside className="panel p-6 lg:sticky lg:top-32">
            <h2 className="font-display text-lg font-semibold text-ink">{t('Cart.Summary.Title')}</h2>

            <dl className="tabular mt-5 flex flex-col gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{t('Cart.Summary.Listings', { count: items.length })}</dt>
                <dd className="text-ink">{formatMoney(total, currency)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
                <dt className="font-medium text-ink">{t('Cart.Summary.Total')}</dt>
                <dd className="font-display text-3xl leading-none font-semibold tracking-tight text-ink">
                  {formatMoney(total, currency)}
                </dd>
              </div>
            </dl>

            <Button.Action
              size="lg" full className="mt-6"
              loading={busy}
              disabled={overStock.length > 0}
              onClick={() => setAsking(true)}
            >
              {t('Product.Buy.ConfirmLabel')}
            </Button.Action>

            {overStock.length > 0 && (
              <p className="mt-3 text-xs leading-relaxed text-alert">
                {t('Cart.LowerAmounts')}
              </p>
            )}

            <p className="mt-5 border-t border-line pt-5 text-xs leading-relaxed text-muted">
              {t('Cart.NothingPaidHere')} {groups.length > 1 && t('Cart.SplitNote')}
            </p>
          </aside>
        </div>
      )}

      {/* One question for the whole basket, not one per seller. The commitment
          is the same on each part of it. */}
      <Confirm
        open={asking}
        title={t('Product.Buy.ConfirmTitle')}
        body={t('Product.Buy.ConfirmBody')}
        confirmLabel={t('Product.Buy.ConfirmLabel')}
        confirmColor="primary"
        loading={busy}
        onConfirm={place}
        onCancel={() => setAsking(false)}
      />
    </div>
  )
}

export default Cart
