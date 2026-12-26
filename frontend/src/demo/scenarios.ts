import { formatProgress } from '../format'
import { matchedItems, type Order } from '../order/order'
import { applyEvent, type OrderEvent } from '../order/workflow'
import { invoiceFileName, offers, receivedOrder } from './source'

/** Состояние заявки, которое можно открыть по ссылке. */
export interface Scenario {
  id: string
  title: string
  order: Order
}

const replay = (order: Order, ...events: OrderEvent[]): Order => events.reduce(applyEvent, order)

const matchingTitle = (order: Order): string =>
  `Подбор, ${formatProgress(matchedItems(order).length, order.items.length)}`

// Каждое состояние получено событиями из предыдущего, поэтому невозможных среди них нет.
const matching = replay(
  receivedOrder,
  { type: 'matchingStarted' },
  { type: 'offersAdded', offers: new Map([...offers].slice(0, 3)) },
)
const invoiced = replay(
  matching,
  { type: 'offersAdded', offers },
  { type: 'invoiceIssued', fileName: invoiceFileName },
)
const approval = replay(invoiced, { type: 'approvalRequested' })
const confirmed = replay(approval, { type: 'orderConfirmed' })
const paid = replay(confirmed, { type: 'invoicePaid' })

/** Заявка ровно в том состоянии, которое описано в order.json. */
const initialScenario: Scenario = {
  id: 'invoiced',
  title: matchingTitle(invoiced),
  order: invoiced,
}

export const scenarios: readonly Scenario[] = [
  { id: 'received', title: 'Получена', order: receivedOrder },
  { id: 'matching', title: matchingTitle(matching), order: matching },
  initialScenario,
  { id: 'approval', title: 'Согласование', order: approval },
  { id: 'confirmed', title: 'Подтверждена', order: confirmed },
  { id: 'paid', title: 'Счёт оплачен', order: paid },
]

export const findScenario = (id: string | null): Scenario =>
  scenarios.find((scenario) => scenario.id === id) ?? initialScenario

/** Находит состояние, в которое заявка пришла после решения покупателя. */
export const scenarioOf = ({ stage, invoice }: Order): Scenario =>
  scenarios.find(
    ({ order }) => order.stage === stage && order.invoice?.isPaid === invoice?.isPaid,
  ) ?? initialScenario
