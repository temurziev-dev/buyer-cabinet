import { useEffect, useState } from 'react'
import type { Order } from '../order/order'
import { applyEvent, type BuyerDecision } from '../order/workflow'
import { findScenario, scenarioOf } from './scenarios'

const PARAM = 'state'

const scenarioFromUrl = () => findScenario(new URLSearchParams(window.location.search).get(PARAM))

/** Держит учебную заявку. У каждого состояния своя ссылка, «Назад» возвращает предыдущее. */
export function useDemoOrder() {
  const [order, setOrder] = useState(() => scenarioFromUrl().order)

  useEffect(() => {
    const restore = () => {
      const scenario = scenarioFromUrl()
      // Переход к строке списка тоже попадает в историю, но заявка при этом не меняется.
      setOrder((current) => (scenarioOf(current) === scenario ? current : scenario.order))
    }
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
