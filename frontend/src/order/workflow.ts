import type { Offer, Order, Stage } from './order'

/** Переходы между этапами. Счёта здесь нет: его выставляют и оплачивают независимо от этапа. */
const transitions = {
  matchingStarted: { from: 'received', to: 'matching' },
  offersAdded: { from: 'matching', to: 'matching' },
  approvalRequested: { from: 'matching', to: 'approval' },
  searchResumed: { from: 'approval', to: 'matching' },
  orderConfirmed: { from: 'approval', to: 'confirmed' },
  decisionReopened: { from: 'confirmed', to: 'approval' },
} as const satisfies Record<string, { from: Stage; to: Stage }>

type StageEvent = keyof typeof transitions

/** Решения покупателя. Остальные события приходят от поставщика. */
export type BuyerDecision = 'searchResumed' | 'orderConfirmed' | 'decisionReopened'

export type OrderEvent =
  | { type: Exclude<StageEvent, 'offersAdded'> }
  | { type: 'offersAdded'; offers: ReadonlyMap<number, Offer> }
  | { type: 'invoiceIssued'; fileName: string }
  | { type: 'invoicePaid' }

/** Возвращает заявку после события. Событие не по этапу означает ошибку в вызывающем коде. */
export function applyEvent(order: Order, event: OrderEvent): Order {
  switch (event.type) {
    case 'invoiceIssued':
      if (order.invoice) throw new Error('Счёт уже выставлен')
      return { ...order, invoice: { fileName: event.fileName, isPaid: false } }
    case 'invoicePaid':
      if (!order.invoice) throw new Error('Нельзя оплатить счёт, который не выставлен')
      return { ...order, invoice: { ...order.invoice, isPaid: true } }
    case 'offersAdded':
      return { ...moveStage(order, event.type), items: withOffers(order.items, event.offers) }
    default:
      return moveStage(order, event.type)
  }
}

function moveStage(order: Order, event: StageEvent): Order {
  const { from, to } = transitions[event]
  if (order.stage !== from) {
    throw new Error(`Событие ${event} невозможно на этапе ${order.stage}`)
  }
  if (event === 'decisionReopened' && order.invoice?.isPaid) {
    throw new Error('После оплаты состав заказа уже не меняется')
  }
  return { ...order, stage: to, isSearchResumed: event === 'searchResumed' }
}

const withOffers = (items: Order['items'], offers: ReadonlyMap<number, Offer>) =>
  items.map((item) => ({ ...item, offer: offers.get(item.id) ?? item.offer }))
