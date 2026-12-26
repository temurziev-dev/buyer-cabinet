import { formatPositions } from '../format'
import { matchedItems, missingItems, type Order } from '../order/order'
import type { BuyerDecision } from '../order/workflow'

interface DecisionButtonsProps {
  order: Order
  onDecide: (decision: BuyerDecision) => void
}

export function DecisionButtons({ order, onDecide }: DecisionButtonsProps) {
  return (
    <div className="flex flex-wrap gap-2 tablet:gap-1">
      <button
        type="button"
        className="button bg-ink text-white hover:bg-ink-soft max-tablet:grow"
        onClick={() => onDecide('orderConfirmed')}
      >
        Оформить {formatPositions(matchedItems(order).length)}
      </button>
      {missingItems(order).length > 0 && (
        <button
          type="button"
          className="button hover:bg-tile max-tablet:grow max-tablet:border-[1.5px]"
          onClick={() => onDecide('searchResumed')}
        >
          Искать дальше
        </button>
      )}
    </div>
  )
}
