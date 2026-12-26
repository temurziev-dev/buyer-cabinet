import type { Offer, Order } from '../order/order'
import source from './order.json'

type SourceItem = (typeof source.items)[number]

/** Предложения поставщика по номерам позиций. У неподобранной строки в файле стоят null. */
export const offers: ReadonlyMap<number, Offer> = new Map(
  source.items.flatMap((item) => {
    const offer = toOffer(item)
    return offer ? [[item.id, offer] as const] : []
  }),
)

/** Заявка в момент получения, до подбора. */
export const receivedOrder: Order = {
  number: source.number,
  payer: source.payer,
  stage: 'received',
  isSearchResumed: false,
  items: source.items.map(({ id, clientName, quantity, unit }) => ({
    id,
    clientName,
    quantity,
    unit,
    offer: null,
  })),
  invoice: null,
}

export const invoiceFileName = source.invoice.filename

function toOffer(item: SourceItem): Offer | null {
  if (item.supplierName === null) return null
  const { supplierName, unitPriceKopecks, lineTotalKopecks, shippingEta } = item
  return { supplierName, unitPriceKopecks, lineTotalKopecks, shippingTerm: shippingEta }
}
