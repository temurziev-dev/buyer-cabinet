// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { findScenario } from '../demo/scenarios'
import type { Order, Stage } from '../order/order'
import { StatusMessage } from './StatusMessage'

afterEach(cleanup)

const { order } = findScenario('approval')
const offer = order.items[0]!.offer

/** Та же заявка, где не подобраны только позиции с указанными номерами. */
const orderWithout = (missingIds: number[], stage: Stage): Order => ({
  ...order,
  stage,
  items: order.items.map((item) => ({
    ...item,
    offer: missingIds.includes(item.id) ? null : (item.offer ?? offer),
  })),
})

const renderStatus = (current: Order) =>
  render(<StatusMessage order={current} onDecide={() => {}} />)

it('когда подобрано всё, предлагает оформить заказ целиком', () => {
  renderStatus(orderWithout([], 'approval'))
  expect(screen.getByRole('heading')).toHaveTextContent('Проверьте заказ')
  expect(screen.getByText('Подобрали все 10 позиций.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Оформить 10\sпозиций$/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Искать дальше' })).not.toBeInTheDocument()
})

it('когда не хватает нескольких позиций, называет их номера', () => {
  renderStatus(orderWithout([9, 10], 'approval'))
  expect(screen.getByRole('heading')).toHaveTextContent('Заказать без № 9 и № 10?')
  expect(screen.getByText('Их не нашли, остальные 8 подобраны.')).toBeInTheDocument()
})

it('в подтверждённом заказе без пропусков не пишет, чего в нём нет', () => {
  renderStatus(orderWithout([], 'confirmed'))
  expect(screen.getByText('Оформили 10 позиций.')).toBeInTheDocument()
})
