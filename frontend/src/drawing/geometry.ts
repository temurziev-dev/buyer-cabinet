/** Точка или направление в пространстве, миллиметры. */
export type Vector = readonly [x: number, y: number, z: number]
/** Точка на чертеже. */
export type Point = readonly [x: number, y: number]

export const add = (a: Vector, b: Vector): Vector => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

export const scale = (a: Vector, factor: number): Vector => [
  a[0] * factor,
  a[1] * factor,
  a[2] * factor,
]

export const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

export const normalize = (a: Vector): Vector => scale(a, 1 / Math.hypot(...a))

/** Поворачивает единичный вектор к другому, перпендикулярному. Угол в радианах. */
export const rotateTowards = (from: Vector, to: Vector, angle: number): Vector =>
  add(scale(from, Math.cos(angle)), scale(to, Math.sin(angle)))

export const UP: Vector = [0, 0, 1]

/** Направление на зрителя. */
export const VIEW = normalize([1, 1, 1])

/** Во сколько раз изометрия увеличивает размеры в плоскости чертежа. */
export const PROJECTION_SCALE = Math.sqrt(3 / 2)

/** Изометрия: ось x уходит влево вниз, y вправо вниз, z вверх. */
export const project = ([x, y, z]: Vector): Point => [
  (y - x) * Math.cos(Math.PI / 6),
  (x + y) / 2 - z,
]

/** Насколько точки в среднем близки к зрителю. */
export const depthOf = (points: readonly Vector[]): number =>
  points.reduce((sum, point) => sum + dot(point, VIEW), 0) / points.length

/** Порядок рисования: ближние тела ложатся поверх дальних. */
export const byDepth = (a: { depth: number }, b: { depth: number }): number => a.depth - b.depth

/** Видимая половина трубы: нормаль на зрителя и нормаль у нижнего края контура. */
export function visibleNormals(axis: Vector): { front: Vector; bottom: Vector } {
  const front = normalize(add(VIEW, scale(axis, -dot(VIEW, axis))))
  return { front, bottom: cross(axis, front) }
}

/** Положение детали: точка, направление оси и сторона, в которую деталь поворачивает. */
export interface Frame {
  origin: Vector
  direction: Vector
  side: Vector
}

/** Начало чертежа: ось уходит вправо вниз, повороты и ответвления вправо вверх. */
export const START: Frame = { origin: [0, 0, 0], direction: [0, 1, 0], side: [-1, 0, 0] }

export const advance = (frame: Frame, distance: number): Frame => ({
  ...frame,
  origin: add(frame.origin, scale(frame.direction, distance)),
})

export const turn = ({ origin, direction, side }: Frame, angle: number): Frame => ({
  origin,
  direction: rotateTowards(direction, side, angle),
  side: rotateTowards(side, scale(direction, -1), angle),
})

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

const SCREEN_X = normalize([-1, 1, 0])
const SCREEN_Y = normalize([1, 1, -2])

/** Рамка вокруг окружности, которую видно под углом. */
export function circleBox({ origin, direction }: Frame, radius: number): Box {
  const [x, y] = project(origin)
  const halfWidth = radius * PROJECTION_SCALE * Math.sqrt(1 - dot(direction, SCREEN_X) ** 2)
  const halfHeight = radius * PROJECTION_SCALE * Math.sqrt(1 - dot(direction, SCREEN_Y) ** 2)
  return { left: x - halfWidth, top: y - halfHeight, right: x + halfWidth, bottom: y + halfHeight }
}

export const unite = (boxes: readonly Box[]): Box => ({
  left: Math.min(...boxes.map((box) => box.left)),
  top: Math.min(...boxes.map((box) => box.top)),
  right: Math.max(...boxes.map((box) => box.right)),
  bottom: Math.max(...boxes.map((box) => box.bottom)),
})

export const sizeOf = ({ left, top, right, bottom }: Box) => ({
  width: right - left,
  height: bottom - top,
})

export const centerOf = ({ left, top, right, bottom }: Box): Point => [
  (left + right) / 2,
  (top + bottom) / 2,
]

/** Место точки в рамке в процентах, чтобы поставить поверх чертежа обычный текст. */
export function positionIn(box: Box, [x, y]: Point): { left: string; top: string } {
  const { width, height } = sizeOf(box)
  return {
    left: `${((x - box.left) / width) * 100}%`,
    top: `${((y - box.top) / height) * 100}%`,
  }
}

export const pairs = <T>(items: readonly T[]): [T, T][] =>
  items.slice(1).map((item, index) => [items[index]!, item])

/** Расстояние от точки до ломаной. */
export const distanceToPath = (point: Point, path: readonly Point[]): number =>
  Math.min(...pairs(path).map((segment) => distanceToSegment(point, segment)))

function distanceToSegment([x, y]: Point, [from, to]: [Point, Point]): number {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const share = ((x - from[0]) * dx + (y - from[1]) * dy) / (dx ** 2 + dy ** 2)
  const nearest = Math.min(1, Math.max(0, share))
  return Math.hypot(x - from[0] - nearest * dx, y - from[1] - nearest * dy)
}

export const formatPoint = ([x, y]: Point): string => `${Math.round(x)} ${Math.round(y)}`

export const polylinePath = (points: readonly Point[]): string =>
  `M${points.map(formatPoint).join('L')}`
