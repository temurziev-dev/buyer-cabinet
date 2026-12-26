import { clsx } from 'clsx'
import type { Part } from './parts'

/** painted: товар подобран, outline: ещё нет, missing: не хватает только его. */
export type PartLook = 'painted' | 'outline' | 'missing'

interface PartShapeProps {
  part: Part
  look: PartLook
  isDimmed?: boolean
}

/** Белый контур всегда лежит под краской, поэтому бледная деталь не просвечивает насквозь. */
export function PartShape({ part, look, isDimmed = false }: PartShapeProps) {
  return (
    <>
      <g
        className={clsx(
          'fill-white transition-colors duration-200',
          look === 'missing' && '[stroke-dasharray:4_3]',
          strokeOf(look, isDimmed),
        )}
      >
        {part.solids.map(({ id, transform, outline }) => (
          <g key={id} transform={transform}>
            {outline.map((path) => (
              <path key={path} d={path} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        ))}
      </g>
      <g
        className={clsx(
          'transition-opacity duration-300',
          look !== 'painted' && 'opacity-0',
          look === 'painted' && isDimmed && 'opacity-25',
        )}
      >
        {part.solids.map(({ id, transform, painted }) => (
          <g key={id} transform={transform}>
            {painted.map(({ path, fill, stroke }) => (
              <path
                key={path}
                d={path}
                fill={fill}
                stroke={stroke}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        ))}
      </g>
    </>
  )
}

function strokeOf(look: PartLook, isDimmed: boolean): string {
  if (look === 'missing') return isDimmed ? 'stroke-outline' : 'stroke-ink'
  return isDimmed ? 'stroke-track' : 'stroke-outline'
}
