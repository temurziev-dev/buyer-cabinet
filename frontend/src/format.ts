import type { OrderItem } from './order/order'

const NBSP = '\u00a0'

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  trailingZeroDisplay: 'stripIfInteger',
})
const pluralRules = new Intl.PluralRules('ru-RU')
const list = new Intl.ListFormat('ru-RU')

export const formatMoney = (kopecks: number): string => rubles.format(kopecks / 100)

export const formatQuantity = ({ quantity, unit }: OrderItem): string => `${quantity}${NBSP}${unit}`

/** «9 из 10». */
export const formatProgress = (done: number, total: number): string =>
  `${done}${NBSP}из${NBSP}${total}`

/** Винительный падеж: «1 позицию», «3 позиции», «9 позиций». */
export function formatPositions(count: number): string {
  const rule = pluralRules.select(count)
  const word = rule === 'one' ? 'позицию' : rule === 'few' ? 'позиции' : 'позиций'
  return `${count}${NBSP}${word}`
}

/** «№ 10», «№ 9 и № 10». */
export const formatNumbers = (items: readonly OrderItem[]): string =>
  list.format(items.map(({ id }) => `№${NBSP}${id}`))

/** Название товара без переноса между числом и единицей: «3000 мм», «2 м». */
export const formatName = (name: string): string =>
  name.replace(/(\d) (мм|м)(?![а-яё])/g, `$1${NBSP}$2`)

export const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)
