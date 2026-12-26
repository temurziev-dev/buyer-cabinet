import { useRef } from 'react'
import { ChevronIcon } from '../components/icons'
import type { Order } from '../order/order'
import { scenarioOf, scenarios } from './scenarios'

interface DemoMenuProps {
  order: Order
  onSelect: (order: Order) => void
}

/** Показывает заявку на других этапах. В рабочем кабинете этого меню нет. */
export function DemoMenu({ order, onSelect }: DemoMenuProps) {
  const menuRef = useRef<HTMLDetailsElement>(null)
  const current = scenarioOf(order)

  const select = (next: Order) => {
    menuRef.current?.removeAttribute('open')
    onSelect(next)
  }

  return (
    <details ref={menuRef} className="group relative -mr-4">
      {/* У открытого меню кнопка занимает весь экран, поэтому нажатие мимо списка его закрывает. */}
      <summary className="flex h-11 cursor-pointer list-none items-center gap-1 rounded-full px-4 text-md font-medium text-ink-soft group-open:before:fixed group-open:before:inset-0 group-open:before:z-20 hover:bg-track [&::-webkit-details-marker]:hidden">
        Другие этапы
        <ChevronIcon />
      </summary>
      <ul className="absolute top-full right-4 z-20 mt-1 rounded-3xl bg-white p-2 shadow-xl shadow-ink/15">
        {scenarios.map((scenario) => (
          <li key={scenario.id}>
            <button
              type="button"
              aria-current={scenario === current}
              onClick={() => select(scenario.order)}
              className="flex h-11 w-full min-w-52 cursor-pointer items-center rounded-2xl px-4 text-md whitespace-nowrap hover:bg-tile aria-current:bg-tile aria-current:font-semibold"
            >
              {scenario.title}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
