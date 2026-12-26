import { describe, expect, it } from 'vitest'
import { groupByShippingTerm, matchedItems, missingItems, totalKopecks } from '../order/order'
import { applyEvent } from '../order/workflow'
import source from './order.json'
import { findScenario, scenarioOf, scenarios } from './scenarios'
import { partIcons, scheme } from './scheme'

describe('состояние по умолчанию совпадает с order.json', () => {
  const { order } = findScenario(null)

  it('подобрано 9 позиций из 10 на 131 786 ₽', () => {
    expect(matchedItems(order)).toHaveLength(source.processedCount)
    expect(order.items).toHaveLength(source.totalCount)
    expect(totalKopecks(matchedItems(order))).toBe(source.totalKopecks)
  })

  it('сумма каждой строки равна количеству, умноженному на цену', () => {
    for (const { quantity, offer } of matchedItems(order)) {
      expect(offer.lineTotalKopecks).toBe(quantity * offer.unitPriceKopecks)
    }
  })

  it('у позиции № 10 нет предложения, а счёт не оплачен', () => {
    expect(missingItems(order).map((item) => item.id)).toEqual([10])
    expect(order.invoice).toEqual({ fileName: source.invoice.filename, isPaid: false })
  })

  it('строки собраны по сроку отгрузки', () => {
    const groups = [...groupByShippingTerm(matchedItems(order))]
    expect(groups.map(([term, items]) => [term, items.map((item) => item.id)])).toEqual([
      ['2-3 рабочих дня после оплаты', [1, 2, 3, 4, 5, 6, 7]],
      ['5-7 рабочих дней после оплаты', [8, 9]],
    ])
  })
})

describe('ссылки на состояния', () => {
  it.each(scenarios)('$id открывается по своему адресу', (scenario) => {
    expect(findScenario(scenario.id)).toBe(scenario)
    expect(scenarioOf(scenario.order)).toBe(scenario)
  })

  it('решения покупателя ведут в другие состояния', () => {
    const { order } = findScenario('approval')
    expect(scenarioOf(applyEvent(order, { type: 'orderConfirmed' })).id).toBe('confirmed')
    expect(scenarioOf(applyEvent(order, { type: 'searchResumed' })).id).toBe('invoiced')
  })
})

it('каждая позиция есть и на чертеже, и среди значков', () => {
  const ids = source.items.map((item) => item.id)
  const drawn = new Set(scheme.parts.map((part) => part.itemId))
  expect([...drawn].toSorted((a, b) => a - b)).toEqual(ids)
  expect([...partIcons.keys()]).toEqual(ids)
})
