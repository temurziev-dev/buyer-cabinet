import { clsx } from 'clsx'
import { useState } from 'react'
import type { Assembly, PlacedPart } from '../drawing/assembly'
import { centerOf, polylinePath, positionIn, sizeOf, type Point } from '../drawing/geometry'
import { PartShape, type PartLook } from '../drawing/PartShape'
import { formatName, formatNumbers } from '../format'
import { missingItems, type Order } from '../order/order'
import { highlightOnHover, type Highlight } from './highlight'
import { itemLink } from './itemLink'
import { PartPicker } from './PartPicker'

interface OrderDrawingProps {
  assembly: Assembly
  order: Order
  highlight: Highlight
}

/** Товары заявки на условном чертеже. Каждая деталь ведёт к своей строке списка. */
export function OrderDrawing({ assembly, order, highlight }: OrderDrawingProps) {
  const [isHintVisible, setIsHintVisible] = useState(true)
  const { parts, bounds } = assembly
  const { width, height } = sizeOf(bounds)

  const items = new Map(order.items.map((item) => [item.id, item]))
  const missing = missingItems(order)
  // Подписана только последняя недостающая деталь: несколько табличек налезли бы друг на друга.
  const lastMissing = missing.length === 1 ? missing[0] : undefined
  const missingPart = parts.find(({ itemId }) => itemId === lastMissing?.id)
  const highlightedPart = parts.find(({ itemId }) => itemId === highlight.itemId)
  const leader = missingPart && leaderFrom(centerOf(missingPart.bounds))

  const nameOf = (itemId: number): string => formatName(items.get(itemId)?.clientName ?? '')
  const lookOf = (itemId: number): PartLook => {
    if (items.get(itemId)?.offer) return 'painted'
    return itemId === lastMissing?.id ? 'missing' : 'outline'
  }
  const hideHint = () => setIsHintVisible(false)

  return (
    <figure
      className="relative"
      aria-label="Условный чертёж: товары заявки и как они могут соединяться"
    >
      <svg
        viewBox={`${bounds.left} ${bounds.top} ${width} ${height}`}
        className="block w-full overflow-visible drop-shadow-[0_16px_12px] drop-shadow-ink/15"
      >
        {parts.map((part) => (
          <a
            key={part.step}
            href={itemLink(part.itemId)}
            aria-label={nameOf(part.itemId)}
            className="pointer-events-none motion-safe:animate-wave"
            style={{ animationDelay: `${0.5 + part.step * 0.06}s` }}
            onClick={hideHint}
            onFocus={() => highlight.set(part.itemId)}
            onBlur={() => highlight.set(null)}
          >
            <PartShape
              part={part}
              look={lookOf(part.itemId)}
              isDimmed={highlightedPart !== undefined && highlightedPart.itemId !== part.itemId}
            />
          </a>
        ))}
        {leader && (
          <path d={polylinePath(leader)} className="stroke-ink" vectorEffect="non-scaling-stroke" />
        )}
        <PartPicker assembly={assembly} highlight={highlight} onPick={hideHint} />
      </svg>
      {lastMissing && leader && (
        <a
          className="absolute -translate-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white motion-safe:animate-pulse"
          style={positionIn(bounds, leader[1])}
          href={itemLink(lastMissing.id)}
          onClick={hideHint}
          {...highlightOnHover(highlight, () => lastMissing.id)}
        >
          {formatNumbers([lastMissing])}
        </a>
      )}
      {highlightedPart && (
        <PartName anchor={positionIn(bounds, topOf(highlightedPart))}>
          {nameOf(highlightedPart.itemId)}
        </PartName>
      )}
      <p
        className={clsx(
          'pointer-events-none absolute right-0 bottom-[20%] w-min text-right text-xs text-muted',
          'transition-opacity duration-300',
          !isHintVisible && 'opacity-0',
        )}
        aria-hidden="true"
      >
        Нажмите на&nbsp;деталь
      </p>
    </figure>
  )
}

/** Подпись над деталью. Сдвиг равен положению, поэтому за край чертежа она не выходит. */
function PartName({
  anchor,
  children,
}: {
  anchor: ReturnType<typeof positionIn>
  children: string
}) {
  return (
    <p
      className="pointer-events-none absolute z-1 max-w-full rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium text-white"
      style={{ ...anchor, transform: `translate(-${anchor.left}, calc(-100% - 0.5rem))` }}
      aria-hidden="true"
    >
      {children}
    </p>
  )
}

const topOf = ({ bounds }: PlacedPart): Point => [centerOf(bounds)[0], bounds.top]

/** Выноска от детали к табличке с номером: влево вниз, где на чертеже пусто. */
const leaderFrom = ([x, y]: Point): [Point, Point] => [
  [x, y],
  [x - 560, y + 290],
]
