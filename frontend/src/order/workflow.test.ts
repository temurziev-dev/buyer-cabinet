import { describe, expect, it } from 'vitest'
import { matchedItems, missingItems, type Order, type Stage } from './order'
import { applyEvent, type BuyerDecision, type OrderEvent } from './workflow'

const pipe = { id: 1, clientName: 'Труба DN110, 3 м', quantity: 8, unit: 'шт.' }
const tee = { id: 2, clientName: 'Тройник DN110 45°', quantity: 4, unit: 'шт.' }
const pipeOffer = {
  supplierName: 'Труба ПВХ DN110',
  unitPriceKopecks: 203_800,
  lineTotalKopecks: 1_630_400,
  shippingTerm: '2-3 рабочих дня после оплаты',
}

const orderAt = (stage: Stage, changes: Partial<Order> = {}): Order => ({
  number: '1',
  payer: { name: '', inn: '', kpp: '', address: '', email: '' },
  stage,
  isSearchResumed: false,
  items: [
    { ...pipe, offer: pipeOffer },
    { ...tee, offer: null },
  ],
  invoice: { fileName: 'invoice.pdf', isPaid: false },
  ...changes,
})

describe('переходы между этапами', () => {
  const stages: Stage[] = ['received', 'matching', 'approval', 'confirmed']
  const allowed: { event: OrderEvent; from: Stage; to: Stage }[] = [
    { event: { type: 'matchingStarted' }, from: 'received', to: 'matching' },
    { event: { type: 'offersAdded', offers: new Map() }, from: 'matching', to: 'matching' },
    { event: { type: 'approvalRequested' }, from: 'matching', to: 'approval' },
    { event: { type: 'searchResumed' }, from: 'approval', to: 'matching' },
    { event: { type: 'orderConfirmed' }, from: 'approval', to: 'confirmed' },
    { event: { type: 'decisionReopened' }, from: 'confirmed', to: 'approval' },
  ]

  it.each(allowed)('$event.type ведёт с этапа $from на этап $to', ({ event, from, to }) => {
    expect(applyEvent(orderAt(from), event).stage).toBe(to)
  })

  it.each(allowed)('$event.type возможно только на этапе $from', ({ event, from }) => {
    for (const stage of stages.filter((other) => other !== from)) {
      expect(() => applyEvent(orderAt(stage), event)).toThrow(/невозможно/)
    }
  })
})

describe('решения покупателя', () => {
  const decide = (order: Order, type: BuyerDecision) => applyEvent(order, { type })

  it('не меняют ни подобранные товары, ни счёт', () => {
    const order = orderAt('approval')
    for (const decision of ['orderConfirmed', 'searchResumed'] as const) {
      const { items, invoice } = decide(order, decision)
      expect(items).toEqual(order.items)
      expect(invoice).toEqual(order.invoice)
    }
  })

  it('поиск помечается повторным, пока поставщик снова не попросит согласовать заказ', () => {
    const resumed = decide(orderAt('approval'), 'searchResumed')
    expect(resumed.isSearchResumed).toBe(true)
    expect(applyEvent(resumed, { type: 'approvalRequested' }).isSearchResumed).toBe(false)
  })

  it('после оплаты передумать нельзя', () => {
    const paid = applyEvent(orderAt('confirmed'), { type: 'invoicePaid' })
    expect(() => decide(paid, 'decisionReopened')).toThrow(/После оплаты/)
  })
})

describe('счёт', () => {
  it.each(['matching', 'approval', 'confirmed'] as const)(
    'на этапе %s выставляется и оплачивается, не двигая заявку',
    (stage) => {
      const issued = applyEvent(orderAt(stage, { invoice: null }), {
        type: 'invoiceIssued',
        fileName: 'invoice.pdf',
      })
      expect(issued).toMatchObject({ stage, invoice: { isPaid: false } })
      expect(applyEvent(issued, { type: 'invoicePaid' })).toMatchObject({
        stage,
        invoice: { isPaid: true },
      })
    },
  )

  it('выставляется один раз, поэтому оплату нельзя сбросить повторным счётом', () => {
    const paid = applyEvent(orderAt('confirmed'), { type: 'invoicePaid' })
    expect(() => applyEvent(paid, { type: 'invoiceIssued', fileName: 'invoice.pdf' })).toThrow(
      /уже выставлен/,
    )
  })

  it('нельзя оплатить, пока он не выставлен', () => {
    expect(() =>
      applyEvent(orderAt('matching', { invoice: null }), { type: 'invoicePaid' }),
    ).toThrow(/не выставлен/)
  })
})

it('новые предложения добавляются к прежним', () => {
  const order = applyEvent(orderAt('matching'), {
    type: 'offersAdded',
    offers: new Map([[tee.id, { ...pipeOffer, supplierName: 'Тройник ПВХ DN110' }]]),
  })
  expect(matchedItems(order).map((item) => item.offer.supplierName)).toEqual([
    'Труба ПВХ DN110',
    'Тройник ПВХ DN110',
  ])
  expect(missingItems(order)).toEqual([])
})
