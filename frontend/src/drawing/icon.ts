import type { Frame } from './geometry'
import { buildPart, type Part, type PartSpec } from './parts'

/** Труба на значке ещё короче, чем на чертеже: иначе она не помещается в плитку. */
const ICON_PIPE_SCALE = 0.45

/** Детали на значках уходят вправо вверх: левый верхний угол плитки остаётся для номера. */
const ICON_FRAME: Frame = { origin: [0, 0, 0], direction: [-1, 0, 0], side: [0, 1, 0] }

export function buildIcon(spec: PartSpec): Part {
  const visible = spec.kind === 'pipe' ? { ...spec, length: spec.length * ICON_PIPE_SCALE } : spec
  return buildPart(visible, ICON_FRAME)
}
