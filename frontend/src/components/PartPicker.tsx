import { clsx } from 'clsx'
import type { MouseEvent } from 'react'
import { partNear, type Assembly } from '../drawing/assembly'
import { sizeOf, type Point } from '../drawing/geometry'
import { highlightOnHover, type Highlight } from './highlight'
import { openItem } from './itemLink'

/** Насколько можно промахнуться мимо детали, в пикселях экрана. */
const REACH = 22

interface PartPickerProps {
  assembly: Assembly
  highlight: Highlight
  onPick: () => void
}

/**
 * Прозрачный слой поверх чертежа, который сам находит ближайшую к указателю деталь. Ссылкам на
 * деталях это не доверить: Chrome на телефоне выбирает цель касания по рамкам элементов,
 * а у косых труб рамки перекрываются. Ссылки нужны для клавиатуры и программ чтения с экрана.
 */
export function PartPicker({ assembly, highlight, onPick }: PartPickerProps) {
  const { left, top } = assembly.bounds
  const { width, height } = sizeOf(assembly.bounds)

  const itemAt = ({ currentTarget, clientX, clientY }: MouseEvent) => {
    const box = currentTarget.getBoundingClientRect()
    const scale = width / box.width
    const point: Point = [left + (clientX - box.left) * scale, top + (clientY - box.top) * scale]
    return partNear(assembly, point, REACH * scale)?.itemId
  }

  return (
    <rect
      x={left}
      y={top}
      width={width}
      height={height}
      className={clsx('fill-transparent', highlight.itemId !== null && 'cursor-pointer')}
      aria-hidden="true"
      onClick={(event) => {
        const itemId = itemAt(event)
        if (itemId === undefined) return
        openItem(itemId)
        highlight.set(null)
        onPick()
      }}
      {...highlightOnHover(highlight, itemAt)}
    />
  )
}
