import type { ReactNode } from 'react'
import { formatName, formatNumbers, formatPositions, formatProgress, lowerFirst } from '../format'
import { matchedItems, missingItems, type Order, type OrderItem } from '../order/order'
import type { BuyerDecision } from '../order/workflow'
import { DecisionButtons } from './DecisionButtons'
import { CheckIcon } from './icons'
import { itemLink } from './itemLink'

interface StatusMessageProps {
  order: Order
  onDecide: (decision: BuyerDecision) => void
}

/** Что происходит с заявкой и нужно ли что-то от покупателя. */
export function StatusMessage({ order, onDecide }: StatusMessageProps) {
  const matched = matchedItems(order)
  const missing = missingItems(order)

  switch (order.stage) {
    case 'received':
      return (
        <Message title="Заявка принята" action={<NothingToDo />}>
          Подбор ещё не начат.
        </Message>
      )
    case 'matching':
      return (
        <Message
          title={`Подобрали ${formatProgress(matched.length, order.items.length)}`}
          action={<NothingToDo />}
        >
          <SearchStatus missing={missing} isResumed={order.isSearchResumed} />
        </Message>
      )
    case 'approval':
      return (
        <Message
          title={missing.length > 0 ? `Заказать без ${formatNumbers(missing)}?` : 'Проверьте заказ'}
          action={
            <BottomBarOnPhone>
              <DecisionButtons order={order} onDecide={onDecide} />
            </BottomBarOnPhone>
          }
        >
          <SearchResult missing={missing} matchedCount={matched.length} />
        </Message>
      )
    case 'confirmed':
      return order.invoice?.isPaid ? (
        <Message title="Счёт оплачен" action={<NothingToDo />}>
          Дальше отгрузка, сроки указаны в списке.
        </Message>
      ) : (
        <Message
          title="Заказ подтверждён"
          action={<PaymentReminder onReopen={() => onDecide('decisionReopened')} />}
        >
          Оформили {formatPositions(matched.length)}
          {missing.length > 0 && `, без ${formatNumbers(missing)}`}.
        </Message>
      )
  }
}

interface MessageProps {
  title: string
  children: ReactNode
  action: ReactNode
}

function Message({ title, children, action }: MessageProps) {
  return (
    <div aria-live="polite" className="*:pointer-events-auto *:w-fit">
      <h2 className="text-3xl leading-[1.08] font-semibold tracking-tight text-balance tablet:text-4xl">
        {title}
      </h2>
      <p className="mt-2 text-pretty text-muted tablet:mt-3 tablet:max-w-80 tablet:text-lg">
        {children}
      </p>
      <div className="mt-3 tablet:mt-4">{action}</div>
    </div>
  )
}

function SearchStatus({ missing, isResumed }: { missing: OrderItem[]; isResumed: boolean }) {
  const [first] = missing
  if (!first) return 'Готовим заказ на согласование.'
  if (missing.length > 1) return `Ищем остальные ${missing.length}.`
  return (
    <>
      {isResumed ? 'Снова' : 'Ещё'} ищем{' '}
      <a href={itemLink(first.id)} className="text-ink underline underline-offset-3">
        {formatNumbers(missing)}
      </a>
      , <span className="inline-block">{lowerFirst(formatName(first.clientName))}.</span>
    </>
  )
}

function SearchResult({ missing, matchedCount }: { missing: OrderItem[]; matchedCount: number }) {
  const [first] = missing
  if (!first) return `Подобрали все ${formatPositions(matchedCount)}.`
  const lost = missing.length === 1 ? formatName(first.clientName) : 'Их'
  return `${lost} не нашли, остальные ${matchedCount} подобраны.`
}

const NothingToDo = () => (
  <p className="flex items-center gap-2 rounded-full bg-page py-2 pr-3.5 pl-3 text-md font-medium">
    <CheckIcon className="text-success" />
    От вас ничего не нужно
  </p>
)

function PaymentReminder({ onReopen }: { onReopen: () => void }) {
  return (
    <>
      <p className="rounded-full bg-accent-soft px-3.5 py-2 text-md font-medium text-accent-dark">
        Осталось оплатить счёт
      </p>
      <button
        type="button"
        className="mt-1 h-11 cursor-pointer text-md font-medium underline underline-offset-4"
        onClick={onReopen}
      >
        Изменить решение
      </button>
    </>
  )
}

/** На телефоне решение всегда под рукой, на широком экране остаётся рядом с текстом. */
function BottomBarOnPhone({ children }: { children: ReactNode }) {
  return (
    <div className="max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-10 max-tablet:rounded-t-3xl max-tablet:bg-white max-tablet:p-4 max-tablet:shadow-[0_-8px_28px] max-tablet:shadow-ink/15 tablet:pt-2">
      {children}
    </div>
  )
}
