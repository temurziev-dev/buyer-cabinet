export type Stage = 'received' | 'matching' | 'approval' | 'confirmed'

/** Предложение поставщика. Деньги хранятся в копейках, чтобы суммы складывались без дробей. */
export interface Offer {
  supplierName: string
  unitPriceKopecks: number
  lineTotalKopecks: number
  shippingTerm: string
}

export interface OrderItem {
  id: number
  clientName: string
  quantity: number
  unit: string
  /** null, пока товар не подобран: ни цены, ни срока у такой позиции ещё нет. */
  offer: Offer | null
}

export type MatchedItem = OrderItem & { offer: Offer }

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
}

export interface Invoice {
  fileName: string
  isPaid: boolean
}

export interface Order {
  number: string
  payer: Payer
  stage: Stage
  /** Покупатель попросил искать дальше, хотя поставщик предлагал заказать без позиции. */
  isSearchResumed: boolean
  items: readonly OrderItem[]
  invoice: Invoice | null
}

const isMatched = (item: OrderItem): item is MatchedItem => item.offer !== null

export const matchedItems = (order: Order): MatchedItem[] => order.items.filter(isMatched)

export const missingItems = (order: Order): OrderItem[] =>
  order.items.filter((item) => !isMatched(item))

export const totalKopecks = (items: readonly MatchedItem[]): number =>
  items.reduce((sum, item) => sum + item.offer.lineTotalKopecks, 0)

/** Собирает позиции с одинаковым сроком отгрузки. Порядок строк заявки сохраняется. */
export function groupByShippingTerm(items: readonly MatchedItem[]): Map<string, MatchedItem[]> {
  const groups = new Map<string, MatchedItem[]>()
  for (const item of items) {
    const { shippingTerm } = item.offer
    groups.set(shippingTerm, [...(groups.get(shippingTerm) ?? []), item])
  }
  return groups
}

/** Какая часть текущего этапа уже пройдена, от 0 до 1. */
export function stageProgress(order: Order): number {
  if (order.stage === 'matching') return matchedItems(order).length / order.items.length
  return order.stage === 'confirmed' && order.invoice?.isPaid ? 1 : 0
}
