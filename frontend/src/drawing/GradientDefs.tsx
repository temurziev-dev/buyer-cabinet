import type { Part } from './parts'

/** Заливки цилиндров зависят только от направления и материала, поэтому они общие для всей страницы. */
export function GradientDefs({ parts }: { parts: readonly Part[] }) {
  const solids = parts.flatMap((part) => part.solids)
  const gradients = new Map(
    solids.flatMap(({ gradient }) => (gradient ? [[gradient.id, gradient] as const] : [])),
  )
  return (
    <svg className="absolute size-0" aria-hidden="true">
      <defs>
        {[...gradients.values()].map(({ id, stops }) => (
          <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
            {stops.map(({ offset, color }) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>
    </svg>
  )
}
