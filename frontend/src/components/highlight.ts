import type { PointerEvent } from 'react'

/** Общая подсветка строки списка и детали на чертеже. */
export interface Highlight {
  itemId: number | null
  set: (itemId: number | null) => void
}

/**
 * Подсвечивает позицию под мышью. Касания не учитываются: если при касании на странице что-то
 * появляется, Safari на айфоне считает его наведением и не засчитывает нажатие.
 */
export const highlightOnHover = <Target extends Element>(
  highlight: Highlight,
  itemAt: (event: PointerEvent<Target>) => number | undefined,
) => ({
  onPointerMove: (event: PointerEvent<Target>) => {
    if (event.pointerType === 'mouse') highlight.set(itemAt(event) ?? null)
  },
  onPointerLeave: () => highlight.set(null),
})
