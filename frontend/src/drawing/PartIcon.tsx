import { sizeOf } from './geometry'
import type { Part } from './parts'
import { PartShape, type PartLook } from './PartShape'

const PIXELS_PER_MM = 0.115

/** Значок детали. Масштаб общий, поэтому труба 160 толще трубы 110. Крупные ужимаются до плитки. */
export function PartIcon({ part, look }: { part: Part; look: PartLook }) {
  const { width, height } = sizeOf(part.bounds)
  return (
    <svg
      viewBox={`${part.bounds.left} ${part.bounds.top} ${width} ${height}`}
      width={width * PIXELS_PER_MM}
      height={height * PIXELS_PER_MM}
      className="max-h-10 max-w-12"
      aria-hidden="true"
    >
      <PartShape part={part} look={look} />
    </svg>
  )
}
