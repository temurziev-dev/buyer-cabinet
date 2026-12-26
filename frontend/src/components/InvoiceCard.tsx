import { clsx } from 'clsx'
import { formatMoney, formatNumbers, formatPositions } from '../format'
import { matchedItems, missingItems, totalKopecks, type Order } from '../order/order'
import { DownloadIcon } from './icons'

interface InvoiceCardProps {
  className?: string
  order: Order
}

/** Сумма и счёт. На телефоне карточка закреплена внизу экрана, если это место не заняли кнопки решения. */
export function InvoiceCard({ className, order }: InvoiceCardProps) {
  const { invoice } = order
  const matched = matchedItems(order)

  if (matched.length === 0) {
    return (
      <section
        className={clsx(
          'rounded-card bg-ink p-7 text-white max-tablet:hidden desktop:h-panel',
          className,
        )}
      >
        <InvoiceStatus>Счёт</InvoiceStatus>
        <p className="mt-2.5 text-2xl leading-tight font-semibold">Появится после подбора</p>
      </section>
    )
  }

  return (
    <section
      className={clsx(
        'grid grid-cols-[1fr_auto] items-center gap-x-3 bg-ink px-4 pt-3 pb-3.5 text-white',
        'tablet:flex tablet:flex-col tablet:items-stretch tablet:rounded-card tablet:p-7',
        'desktop:h-panel',
        order.stage === 'approval'
          ? 'max-tablet:rounded-card'
          : 'max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-10 max-tablet:rounded-t-3xl',
        className,
      )}
    >
      <InvoiceStatus isPaid={invoice?.isPaid}>
        {!invoice ? 'Пока подобрали на' : invoice.isPaid ? 'Счёт оплачен' : 'Счёт не оплачен'}
      </InvoiceStatus>
      <p className="row-start-3 text-2xl leading-tight font-semibold tracking-tight whitespace-nowrap tablet:mt-2 tablet:text-4xl">
        {formatMoney(totalKopecks(matched))}
      </p>
      <p className="col-span-2 row-start-1 mb-2 text-sm text-pretty text-on-ink tablet:mt-2.5 tablet:mb-6 tablet:text-md">
        За {formatPositions(matched.length)}. {noteFor(order)}
      </p>
      {invoice && (
        <a
          href={`${import.meta.env.BASE_URL}${invoice.fileName}`}
          download
          className="col-start-2 row-span-2 row-start-2 button bg-white text-ink hover:bg-track tablet:mt-auto"
        >
          <DownloadIcon />
          Скачать счёт
        </a>
      )}
    </section>
  )
}

function InvoiceStatus({ isPaid = false, children }: { isPaid?: boolean; children: string }) {
  return (
    <h2
      className={clsx(
        'row-start-2 flex items-center gap-2 text-sm tablet:text-md',
        'before:size-2 before:rounded-full before:bg-current',
        isPaid ? 'text-success-bright' : 'text-on-ink',
      )}
    >
      {children}
    </h2>
  )
}

/** Что нужно знать о сумме прямо сейчас. */
function noteFor(order: Order): string {
  const missing = missingItems(order)
  if (!order.invoice) return 'Счёт будет после подбора.'
  if (order.invoice.isPaid) return 'В учебном PDF отметки об оплате нет.'
  if (order.stage === 'approval') return 'До оплаты можно передумать.'
  if (order.stage === 'confirmed') return 'Это демо, платить не нужно.'
  return missing.length > 0 ? `Если найдём ${formatNumbers(missing)}, сумма изменится.` : ''
}
