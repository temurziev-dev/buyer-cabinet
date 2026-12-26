import { describe, expect, it } from 'vitest'
import { formatMoney, formatName, formatNumbers, formatPositions, lowerFirst } from './format'

const item = (id: number) => ({ id, clientName: '', quantity: 1, unit: 'шт.', offer: null })

describe('formatMoney', () => {
  it('разделяет тысячи неразрывным пробелом', () => {
    expect(formatMoney(13_178_600)).toBe('131\u00a0786\u00a0₽')
  })

  it('показывает копейки, только когда они есть', () => {
    expect(formatMoney(90_550)).toBe('905,50\u00a0₽')
    expect(formatMoney(90_500)).toBe('905\u00a0₽')
  })
})

it.each([
  [1, '1\u00a0позицию'],
  [3, '3\u00a0позиции'],
  [9, '9\u00a0позиций'],
  [11, '11\u00a0позиций'],
  [21, '21\u00a0позицию'],
])('formatPositions(%i)', (count, text) => {
  expect(formatPositions(count)).toBe(text)
})

it('formatNumbers перечисляет номера позиций', () => {
  expect(formatNumbers([item(10)])).toBe('№\u00a010')
  expect(formatNumbers([item(4), item(10)])).toBe('№\u00a04 и №\u00a010')
})

it('formatName не отрывает число от единицы и не трогает остальное', () => {
  expect(formatName('Труба DN160 SN4, 3000 мм')).toBe('Труба DN160 SN4, 3000\u00a0мм')
  expect(formatName('Труба Ду110, 3 м')).toBe('Труба Ду110, 3\u00a0м')
  expect(formatName('Комплект 2 муфты')).toBe('Комплект 2 муфты')
})

it('lowerFirst меняет только первую букву', () => {
  expect(lowerFirst('Тройник DN160/110')).toBe('тройник DN160/110')
})
