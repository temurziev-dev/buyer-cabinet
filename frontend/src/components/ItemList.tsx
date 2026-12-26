import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import type { Part } from '../drawing/parts'
import { PartIcon } from '../drawing/PartIcon'
import {
  groupByShippingTerm,
  matchedItems,
  missingItems,
  type Order,
  type OrderItem,
  type Stage,
} from '../order/order'
import type { Highlight } from './highlight'
import { ItemRow } from './ItemRow'

const MISSING_TITLES: Record<Stage, string> = {
  received: 'Подбор ещё не начат',
  matching: 'Ещё ищем',
  approval: 'Не нашли',
  confirmed: 'Не входит в заказ',
}

interface ItemListProps {
  className?: string
  order: Order
  icons: ReadonlyMap<number, Part>
  highlight: Highlight
  /** Кнопки решения под списком. */
  children?: ReactNode
}

export function ItemList({ className, order, icons, highlight, children }: ItemListProps) {
  const missing = missingItems(order)
  // Когда не подобрано много строк, пояснение у каждой только мешает: о цене говорит заголовок.
  const isPriceExpected = missing.length === 1 && order.stage !== 'confirmed'

  const renderRow = (item: OrderItem) => {
    const part = icons.get(item.id)
    return (
      <ItemRow
        key={item.id}
        item={item}
        icon={part && <PartIcon part={part} look={item.offer ? 'painted' : 'outline'} />}
        isPriceExpected={isPriceExpected}
        highlight={highlight}
      />
    )
  }

  return (
    <section
      className={clsx('card px-4.5 pt-4.5 pb-2 tablet:px-8 tablet:pt-5.5 tablet:pb-3.5', className)}
    >
      <h2 className="sr-only">Товары</h2>
      {order.stage === 'approval' && (
        <p className="mb-4.5 rounded-xl bg-accent-soft px-4 py-2.5 text-md">
          Что-то не подходит? Сообщите поставщику номер позиции.
        </p>
      )}
      <div className="flex justify-between border-b border-line pb-3.5">
        <Legend title="Вы просили" detail="мы предлагаем" />
        <Legend className="text-right max-tablet:hidden" title="Сумма" detail="количество × цена" />
      </div>
      {[...groupByShippingTerm(matchedItems(order))].map(([term, items]) => (
        <ItemGroup key={term} title={`Отгрузка за ${term.replace('-', '–')}`}>
          {items.map(renderRow)}
        </ItemGroup>
      ))}
      {missing.length > 0 && (
        <ItemGroup title={MISSING_TITLES[order.stage]} isMissing>
          {missing.map(renderRow)}
        </ItemGroup>
      )}
      {children}
    </section>
  )
}

interface LegendProps {
  className?: string
  title: string
  detail: string
}

function Legend({ className, title, detail }: LegendProps) {
  return (
    <p className={clsx('font-medium', className)}>
      {title}
      <span className="block text-sm font-normal text-muted">{detail}</span>
    </p>
  )
}

interface ItemGroupProps {
  title: string
  isMissing?: boolean
  children: ReactNode
}

function ItemGroup({ title, isMissing = false, children }: ItemGroupProps) {
  return (
    <section>
      <h3
        className={clsx(
          'pt-5 pb-1 text-sm font-medium',
          isMissing ? 'text-accent-dark' : 'text-muted',
        )}
      >
        {title}
      </h3>
      <ul>{children}</ul>
    </section>
  )
}
