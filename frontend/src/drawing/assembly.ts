import {
  byDepth,
  depthOf,
  distanceToPath,
  START,
  unite,
  UP,
  type Box,
  type Frame,
  type Point,
} from './geometry'
import { buildPart, type Part, type PartSpec } from './parts'

/** Деталь и то, что к ней присоединено. */
export interface Joint {
  itemId: number
  /** Поворачивает вверх, а не вбок. */
  isUpright?: boolean
  next?: Joint
  branch?: Joint
}

export interface PlacedPart extends Part {
  itemId: number
  /** Номер по порядку соединения. */
  step: number
  depth: number
}

export interface Assembly {
  /** Детали от дальних к ближним, в порядке рисования. */
  parts: PlacedPart[]
  bounds: Box
}

/** Собирает чертёж из соединений: каждая деталь встаёт на выход предыдущей. */
export function assemble(root: Joint, specs: Readonly<Record<number, PartSpec>>): Assembly {
  const parts: PlacedPart[] = []

  const place = ({ itemId, isUpright, next, branch }: Joint, inlet: Frame): void => {
    const spec = specs[itemId]
    if (!spec) throw new Error(`Не описана деталь для позиции ${itemId}`)
    const part = buildPart(spec, isUpright ? { ...inlet, side: UP } : inlet)
    const depth = depthOf([inlet.origin, part.outlet.origin])
    parts.push({ ...part, itemId, depth, step: parts.length })
    if (next) place(next, part.outlet)
    if (branch && part.branch) place(branch, part.branch)
  }
  place(root, START)

  return { parts: parts.toSorted(byDepth), bounds: unite(parts.map((part) => part.bounds)) }
}

/** Деталь, осевая линия которой ближе всего к точке, если до неё не дальше reach. */
export function partNear({ parts }: Assembly, point: Point, reach: number): PlacedPart | undefined {
  let nearest: PlacedPart | undefined
  let shortest = reach
  for (const part of parts) {
    const distance = Math.min(...part.solids.map(({ axis }) => distanceToPath(point, axis)))
    if (distance <= shortest) {
      nearest = part
      shortest = distance
    }
  }
  return nearest
}
