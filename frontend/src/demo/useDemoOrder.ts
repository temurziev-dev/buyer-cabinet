import { useEffect, useState } from 'react'
import type { Order } from '../order/order'
import { applyEvent, type BuyerDecision } from '../order/workflow'
import { findScenario, scenarioOf } from './scenarios'

const PARAM = 'state'

const orderFromUrl = (): Order =>
  findScenario(new URLSearchParams(window.location.search).get(PARAM)).order

/** Держит учебную заявку. У каждого состояния своя ссылка, «Назад» возвращает предыдущее. */
export function useDemoOrder() {
  const [order, setOrder] = useState(orderFromUrl)

  useEffect(() => {
    const restore = () => setOrder(orderFromUrl())
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  const show = (next: Order) => {
    window.history.pushState(null, '', `?${PARAM}=${scenarioOf(next).id}`)
    window.scrollTo({ top: 0 })
    setOrder(next)
  }
  const decide = (decision: BuyerDecision) => show(applyEvent(order, { type: decision }))

  return { order, show, decide }
}
