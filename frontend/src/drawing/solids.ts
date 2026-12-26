import {
  add,
  advance,
  circleBox,
  depthOf,
  dot,
  formatPoint,
  pairs,
  polylinePath,
  project,
  PROJECTION_SCALE,
  rotateTowards,
  scale,
  unite,
  VIEW,
  visibleNormals,
  type Box,
  type Frame,
  type Point,
  type Vector,
} from './geometry'
import {
  cylinderGradient,
  edgeColor,
  insideColor,
  shade,
  type Gradient,
  type Material,
} from './shading'

interface Shape {
  path: string
  fill: string
  stroke: string
}

/** Тело, готовое к рисованию. Поверхности идут от дальних к ближним. */
export interface Solid {
  id: string
  painted: Shape[]
  /** То же тело контуром, для товара, который ещё не подобран. */
  outline: string[]
  transform?: string
  gradient?: Gradient
  /** Осевая линия на чертеже. */
  axis: Point[]
  depth: number
  bounds: Box
}

/** Цилиндрический участок: длина вдоль оси и радиус. */
export type Section = readonly [length: number, radius: number]

/** Доля радиуса, которую занимает отверстие в торце. */
const BORE = 0.84

/** Прямое тело вращения из цилиндрических участков: труба, муфта, раструб, заглушка. */
export function revolve(
  inlet: Frame,
  sections: readonly Section[],
  material: Material,
  { isOutletOpen = true } = {},
): Solid {
  const outlet = advance(inlet, totalLength(sections))
  const facing = dot(inlet.direction, VIEW)
  const isTowardsViewer = facing >= 0
  const axis = isTowardsViewer ? inlet.direction : scale(inlet.direction, -1)
  const start = isTowardsViewer ? inlet : outlet

  // Ось лежит горизонтально, на место тело ставит transform.
  const [dx, dy] = project(axis)
  const lengthScale = Math.hypot(dx, dy)
  const gradient = cylinderGradient(axis, material)
  const stroke = edgeColor(material)
  const painted: Shape[] = []

  let x = 0
  let end: Ellipse = { width: 0, height: 0 }
  const ordered = isTowardsViewer ? sections : sections.toReversed()
  for (const [index, [length, radius]] of ordered.entries()) {
    const height = radius * PROJECTION_SCALE
    const from = x
    x += length * lengthScale
    end = { width: height * Math.abs(facing), height }
    painted.push({ path: cylinderPath(from, x, end), fill: `url(#${gradient.id})`, stroke })

    const nextRadius = ordered[index + 1]?.[1] ?? 0
    if (nextRadius < radius) {
      painted.push({ path: ellipsePath(x, end), fill: shade(axis, material), stroke })
    }
  }
  if (!isTowardsViewer || isOutletOpen) {
    const bore = { width: end.width * BORE, height: end.height * BORE }
    painted.push({ path: ellipsePath(x, bore), fill: insideColor(material), stroke })
  }

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI
  const position = formatPoint(project(start.origin))
  return {
    id: `${gradient.id} ${position}`,
    painted,
    outline: painted.map((shape) => shape.path),
    transform: `translate(${position}) rotate(${angle.toFixed(1)})`,
    gradient,
    axis: [project(inlet.origin), project(outlet.origin)],
    depth: depthOf([inlet.origin, outlet.origin]),
    bounds: unite(
      sections.flatMap(([length, radius], index) => {
        const section = advance(inlet, totalLength(sections.slice(0, index)))
        return [circleBox(section, radius), circleBox(advance(section, length), radius)]
      }),
    ),
  }
}

const RING_STEPS = 12

/** Изогнутая труба. Поверхность собрана из граней, каждая закрашена по своей нормали. */
export function sweep(path: readonly Frame[], radius: number, material: Material): Solid {
  const normalAt = (frame: Frame, step: number): Vector => {
    const { front, bottom } = visibleNormals(frame.direction)
    return rotateTowards(front, bottom, (step / RING_STEPS - 0.5) * Math.PI)
  }
  const pointAt = (frame: Frame, step: number): Point =>
    project(add(frame.origin, scale(normalAt(frame, step), radius)))

  const steps = Array.from({ length: RING_STEPS + 1 }, (_, step) => step)
  const facets = pairs(path).flatMap(([from, to]) =>
    pairs(steps).map(([top, bottom]) => {
      const color = shade(normalAt(from, (top + bottom) / 2), material)
      const corners = [
        pointAt(from, top),
        pointAt(from, bottom),
        pointAt(to, bottom),
        pointAt(to, top),
      ]
      return { path: polygonPath(corners), fill: color, stroke: color }
    }),
  )
  const contour = polygonPath([
    ...path.map((frame) => pointAt(frame, 0)),
    ...path.slice(-1).flatMap((frame) => steps.map((step) => pointAt(frame, step))),
    ...path.toReversed().map((frame) => pointAt(frame, RING_STEPS)),
    ...path.slice(0, 1).flatMap((frame) => steps.toReversed().map((step) => pointAt(frame, step))),
  ])
  return {
    id: contour,
    painted: [...facets, { path: contour, fill: 'none', stroke: edgeColor(material) }],
    outline: [contour],
    axis: path.map((frame) => project(frame.origin)),
    depth: depthOf(path.map((frame) => frame.origin)),
    bounds: unite(path.map((frame) => circleBox(frame, radius))),
  }
}

export const totalLength = (sections: readonly Section[]): number =>
  sections.reduce((sum, [length]) => sum + length, 0)

interface Ellipse {
  width: number
  height: number
}

const polygonPath = (points: readonly Point[]): string => `${polylinePath(points)}Z`

/** Боковая поверхность: две образующие и дуги видимых краёв. */
function cylinderPath(from: number, to: number, { width, height }: Ellipse): string {
  const arc = `A${width.toFixed(1)} ${height.toFixed(1)} 0 0 1`
  const h = height.toFixed(1)
  return `M${from.toFixed(1)} -${h}L${to.toFixed(1)} -${h}${arc} ${to.toFixed(1)} ${h}L${from.toFixed(1)} ${h}${arc} ${from.toFixed(1)} -${h}Z`
}

function ellipsePath(center: number, { width, height }: Ellipse): string {
  const arc = `A${width.toFixed(1)} ${height.toFixed(1)} 0 0 1`
  const [x, h] = [center.toFixed(1), height.toFixed(1)]
  return `M${x} -${h}${arc} ${x} ${h}${arc} ${x} -${h}Z`
}
