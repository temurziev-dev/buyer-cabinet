import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import type { Order } from '../order/order'
import type { BuyerDecision } from '../order/workflow'
import { StageTrack } from './StageTrack'
import { StatusMessage } from './StatusMessage'

interface StatusCardProps {
  className?: string
  order: Order
  onDecide: (decision: BuyerDecision) => void
  /** Чертёж. */
  children: ReactNode
}

export function StatusCard({ className, order, onDecide, children }: StatusCardProps) {
  return (
    <section
      className={clsx(
        'grid grid-cols-1 gap-y-5 card px-4.5 pt-5.5 pb-5',
        'tablet:grid-cols-[minmax(0,1fr)_clamp(19.5rem,41vw,25rem)] tablet:px-8 tablet:pt-8 tablet:pb-7',
        'desktop:h-panel',
        className,
      )}
    >
      {/* Заголовок бывает длиннее колонки, поэтому текст лежит над чертежом и пропускает нажатия. */}
      <div className="pointer-events-none z-1 tablet:col-[1/-1] tablet:row-start-1">
        <StatusMessage order={order} onDecide={onDecide} />
      </div>
      <div className="tablet:col-start-2 tablet:row-start-1">{children}</div>
      <StageTrack className="self-end tablet:col-[1/-1]" order={order} />
    </section>
  )
}
