// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { scenarios } from './demo/scenarios'

// В jsdom нет прокрутки.
vi.stubGlobal('scrollTo', vi.fn())

afterEach(cleanup)

const openState = (state?: string) => {
  window.history.replaceState(null, '', state ? `/?state=${state}` : '/')
  render(<App />)
}

const status = () => screen.getAllByRole('heading', { level: 2 })[0]
const row = (id: number) => {
  const element = document.getElementById(`item-${id}`)
  if (!element) throw new Error(`Нет строки ${id}`)
  return element
}
/** Кнопки решения повторяются под списком, поэтому берём первую. */
const button = (name: RegExp) => screen.getAllByRole('button', { name })[0]!

describe('заявка из задания', () => {
  beforeEach(() => openState())

  it('показывает номер, плательщика и ход подбора', () => {
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Заявка № 853933')
    expect(status()).toHaveTextContent('Подобрали 9 из 10')
    expect(screen.getByText('От вас ничего не нужно')).toBeInTheDocument()
    expect(screen.getByText('ООО Учебный покупатель')).toBeInTheDocument()
    expect(screen.getByText('ИНН 0000000000')).toBeInTheDocument()
  })

  it('связывает просьбу покупателя с предложением поставщика', () => {
    const pipe = within(row(1))
    expect(pipe.getByText(/Труба НПВХ для наружной канализации/)).toBeInTheDocument()
    expect(pipe.getByText(/Труба ПВХ Sinikon/)).toBeInTheDocument()
    expect(pipe.getByText('16 304 ₽')).toBeInTheDocument()
    expect(pipe.getByText('8 шт. × 2 038 ₽')).toBeInTheDocument()
  })

  it('не выдаёт неподобранную позицию за бесплатную', () => {
    expect(row(10)).toHaveTextContent('Тройник DN160/110 45°')
    expect(row(10)).toHaveTextContent('4 шт.')
    expect(row(10)).toHaveTextContent('цены пока нет')
    expect(row(10)).not.toHaveTextContent('₽')
  })

  it('объясняет, за что сумма и почему она может измениться', () => {
    expect(screen.getByText('131 786 ₽')).toBeInTheDocument()
    expect(screen.getByText('За 9 позиций. Если найдём № 10, сумма изменится.')).toBeInTheDocument()
  })

  it('отдаёт счёт из задания', () => {
    const link = screen.getByRole('link', { name: 'Скачать счёт' })
    expect(link).toHaveAttribute('href', expect.stringMatching(/invoice-demo\.pdf$/))
    expect(link).toHaveAttribute('download')
  })
})

describe('решение покупателя', () => {
  it('можно согласовать заказ без недостающей позиции, а потом передумать', async () => {
    const user = userEvent.setup()
    openState('approval')
    expect(status()).toHaveTextContent('Заказать без № 10?')

    await user.click(button(/^Оформить 9\sпозиций$/))
    expect(status()).toHaveTextContent('Заказ подтверждён')
    expect(screen.getByText('Не входит в заказ')).toBeInTheDocument()
    expect(screen.getByText('Счёт не оплачен')).toBeInTheDocument()

    await user.click(button(/^Изменить решение$/))
    expect(status()).toHaveTextContent('Заказать без № 10?')
  })

  it('можно попросить искать дальше, сумма при этом прежняя', async () => {
    const user = userEvent.setup()
    openState('approval')
    await user.click(button(/^Искать дальше$/))
    expect(status()).toHaveTextContent('Подобрали 9 из 10')
    expect(screen.getByRole('heading', { name: 'Ещё ищем' })).toBeInTheDocument()
    expect(screen.getByText('131 786 ₽')).toBeInTheDocument()
  })

  it('кнопка «Назад» возвращает к выбору', async () => {
    const user = userEvent.setup()
    openState('approval')
    await user.click(button(/^Оформить 9\sпозиций$/))
    expect(window.location.search).toBe('?state=confirmed')
    window.history.back()
    await waitFor(() => expect(status()).toHaveTextContent('Заказать без № 10?'))
  })
})

describe('другие этапы', () => {
  it('до подбора нет ни сумм, ни счёта', () => {
    openState('received')
    expect(status()).toHaveTextContent('Заявка принята')
    expect(screen.getByText('Ещё не выставлен')).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent('₽')
    expect(screen.queryByRole('link', { name: 'Скачать счёт' })).not.toBeInTheDocument()
  })

  it('во время подбора видна промежуточная сумма, счёта ещё нет', () => {
    openState('matching')
    expect(status()).toHaveTextContent('Подобрали 3 из 10')
    expect(screen.getByText('50 184 ₽')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Скачать счёт' })).not.toBeInTheDocument()
  })

  it('после оплаты передумать уже нельзя', () => {
    openState('paid')
    expect(status()).toHaveTextContent('Счёт оплачен')
    expect(screen.queryByRole('button', { name: 'Изменить решение' })).not.toBeInTheDocument()
  })

  it('этап выбирается в меню и попадает в адрес', async () => {
    const user = userEvent.setup()
    openState()
    const menu = screen.getByRole('group')
    await user.click(screen.getByText('Другие этапы'))
    expect(menu).toHaveAttribute('open')
    await user.click(within(menu).getByRole('button', { name: 'Согласование' }))
    expect(menu).not.toHaveAttribute('open')
    expect(status()).toHaveTextContent('Заказать без № 10?')
    expect(window.location.search).toBe('?state=approval')
  })
})

describe('меню этапов с клавиатуры', () => {
  it('закрывается по Escape и возвращает фокус на кнопку', async () => {
    const user = userEvent.setup()
    openState()
    const toggle = screen.getByText('Другие этапы')
    await user.click(toggle)
    await user.tab()
    await user.keyboard('{Escape}')
    expect(screen.getByRole('group')).not.toHaveAttribute('open')
    expect(toggle).toHaveFocus()
  })

  it('закрывается, когда фокус уходит дальше по странице', async () => {
    const user = userEvent.setup()
    openState()
    await user.click(screen.getByText('Другие этапы'))
    for (const _ of scenarios) await user.tab()
    expect(screen.getByRole('group')).toHaveAttribute('open')
    await user.tab()
    expect(screen.getByRole('group')).not.toHaveAttribute('open')
  })
})

it('деталь на чертеже ведёт к своей строке и подписана, пока на ней фокус', () => {
  openState()
  const drawing = within(screen.getByRole('figure'))
  const valve = drawing.getByRole('link', { name: 'Клапан обратный DN110' })
  expect(valve).toHaveAttribute('href', '#item-9')
  expect(drawing.queryByText('Клапан обратный DN110')).not.toBeInTheDocument()

  act(() => valve.focus())
  expect(drawing.getByText('Клапан обратный DN110')).toBeInTheDocument()
})
