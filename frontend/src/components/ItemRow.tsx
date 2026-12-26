import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { formatMoney, formatName, formatQuantity } from '../format'
import type { Offer, OrderItem } from '../order/order'
import { highlightOnHover, type Highlight } from './highlight'
import { itemAnchor } from './itemLink'

interface ItemRowProps {
  item: OrderItem
  icon: ReactNode
  /** Стоит ли предупредить, что цены ещё нет. */
  isPriceExpected: boolean
  highlight: Highlight
}

/** Строка заявки: что просил покупатель, что предложено, сколько и почём. */
export function ItemRow({ item, icon, isPriceExpected, highlight }: ItemRowProps) {
  return (
    <li
      id={itemAnchor(item.id)}
      tabIndex={-1}
      className={clsx(
        'relative -mx-3.5 grid grid-cols-[3.125rem_minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 rounded-2xl px-3.5 py-3',
        'tablet:grid-cols-[3.5rem_minmax(0,1fr)_auto] tablet:gap-x-4 tablet:gap-y-0 tablet:py-2.25 tablet:pl-10.5',
        'scroll-mt-[40vh] outline-none target:bg-accent-soft motion-safe:target:animate-flash',
        highlight.itemId === item.id && 'bg-tile',
      )}
      {...highlightOnHover(highlight, () => item.id)}
    >
      <span className="absolute top-3.5 left-4.75 text-2xs text-muted tablet:top-1/2 tablet:left-3.5 tablet:w-4 tablet:-translate-y-1/2 tablet:text-right tablet:text-xs">
        {item.id}
      </span>
      <span className="row-span-3 grid size-12.5 place-items-center rounded-xl bg-tile tablet:row-span-2 tablet:h-12 tablet:w-14">
        {icon}
      </span>
      {item.offer ? (
        <MatchedCells item={item} offer={item.offer} />
      ) : (
        <PendingCells item={item} isPriceExpected={isPriceExpected} />
      )}
    </li>
  )
}

function MatchedCells({ item, offer }: { item: OrderItem; offer: Offer }) {
  return (
    <>
      <p className="font-medium text-pretty wrap-anywhere">{formatName(item.clientName)}</p>
      <p className="text-right font-semibold whitespace-nowrap">
        {formatMoney(offer.lineTotalKopecks)}
      </p>
      <p className="text-sm text-pretty wrap-anywhere text-muted max-tablet:col-span-2">
        {formatName(offer.supplierName)}
      </p>
      <p className="text-sm text-muted max-tablet:col-span-2 tablet:text-right tablet:whitespace-nowrap">
        {formatQuantity(item)} × {formatMoney(offer.unitPriceKopecks)}
      </p>
    </>
  )
}

function PendingCells({ item, isPriceExpected }: { item: OrderItem; isPriceExpected: boolean }) {
  return (
    <>
      <p className="font-medium text-pretty wrap-anywhere tablet:row-span-2 tablet:self-center">
        {formatName(item.clientName)}
      </p>
      <p className="text-right font-medium whitespace-nowrap tablet:row-span-2 tablet:self-center">
        {formatQuantity(item)}
        {isPriceExpected && (
          <span className="block text-sm font-normal text-muted">цены пока нет</span>
        )}
      </p>
    </>
  )
}
