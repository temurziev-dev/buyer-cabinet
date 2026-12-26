import { add, advance, byDepth, scale, turn, unite, UP, type Box, type Frame } from './geometry'
import type { Material } from './shading'
import { revolve, sweep, totalLength, type Section, type Solid } from './solids'

/** Что за деталь. Размеры в миллиметрах, углы в градусах. */
export type PartSpec =
  | { kind: 'pipe'; diameter: number; length: number }
  | { kind: 'elbow'; diameter: number; angle: number }
  | { kind: 'tee'; diameter: number; branchDiameter: number; angle: number }
  | { kind: 'coupling'; diameter: number }
  | { kind: 'cap'; diameter: number }
  | { kind: 'valve'; diameter: number }

type SpecOf<Kind extends PartSpec['kind']> = Extract<PartSpec, { kind: Kind }>

interface Construction {
  solids: Solid[]
  /** Сюда встаёт следующая деталь. */
  outlet: Frame
  /** Боковой выход тройника. */
  branch?: Frame
}

export interface Part extends Construction {
  bounds: Box
}

/** Стенка фитинга толще трубы, которая в него входит. */
const FITTING_WALL = 1.08
/** Трубы показаны укороченными, иначе рядом с ними не видно фитингов: 3 м это 4,2 диаметра. */
const DIAMETERS_PER_METER = 1.4

/** Строит деталь от точки входа. */
export function buildPart(spec: PartSpec, inlet: Frame): Part {
  const { solids, ...outlets } = construct(spec, inlet)
  return {
    ...outlets,
    solids: solids.toSorted(byDepth),
    bounds: unite(solids.map((solid) => solid.bounds)),
  }
}

function construct(spec: PartSpec, inlet: Frame): Construction {
  switch (spec.kind) {
    case 'pipe':
      return pipe(spec, inlet)
    case 'elbow':
      return elbow(spec, inlet)
    case 'tee':
      return tee(spec, inlet)
    case 'coupling':
      return coupling(spec, inlet)
    case 'cap':
      return cap(spec, inlet)
    case 'valve':
      return valve(spec, inlet)
  }
}

function pipe({ diameter, length }: SpecOf<'pipe'>, inlet: Frame): Construction {
  const radius = diameter / 2
  const visibleLength = (length / 1000) * DIAMETERS_PER_METER * diameter
  return straight(inlet, [[visibleLength, radius], ...socket(radius)], 'pipe')
}

function elbow({ diameter, angle }: SpecOf<'elbow'>, inlet: Frame): Construction {
  const radius = diameter / 2
  const start = straight(inlet, [[radius * 0.4, radius * FITTING_WALL]], 'fitting')
  const path = arc(start.outlet, toRadians(angle), radius * 2.6)
  const bend = sweep(path, radius * FITTING_WALL, 'fitting')
  const end = straight(path.at(-1) ?? start.outlet, socket(radius), 'fitting')
  return { ...end, solids: [...start.solids, bend, ...end.solids] }
}

function tee({ diameter, branchDiameter, angle }: SpecOf<'tee'>, inlet: Frame): Construction {
  const radius = diameter / 2
  const branchRadius = branchDiameter / 2
  const slope = Math.sin(toRadians(angle))
  const bodyLength = branchDiameter / slope + radius
  const neckLength = radius / slope + branchRadius
  const run = straight(inlet, [[bodyLength, radius * FITTING_WALL], ...socket(radius)], 'fitting')
  const branch = straight(
    turn(advance(inlet, bodyLength * 0.4), toRadians(angle)),
    [[neckLength, branchRadius * FITTING_WALL], ...socket(branchRadius)],
    'fitting',
  )
  return { solids: [...run.solids, ...branch.solids], outlet: run.outlet, branch: branch.outlet }
}

function coupling({ diameter }: SpecOf<'coupling'>, inlet: Frame): Construction {
  const radius = diameter / 2
  return straight(inlet, [...socket(radius).toReversed(), ...socket(radius)], 'fitting')
}

function cap({ diameter }: SpecOf<'cap'>, inlet: Frame): Construction {
  const radius = diameter / 2
  const sections: Section[] = [
    [radius * 0.7, radius],
    [radius * 0.45, radius * 1.45],
    [radius * 0.35, radius * 0.8],
  ]
  return straight(inlet, sections, 'fitting', { isOutletOpen: false })
}

function valve({ diameter }: SpecOf<'valve'>, inlet: Frame): Construction {
  const radius = diameter / 2
  const body = straight(
    inlet,
    [
      [radius * 0.35, radius * 1.3],
      [radius * 0.4, radius * 1.7],
      [radius * 2.9, radius * 1.55],
      [radius * 0.4, radius * 1.7],
      [radius * 0.5, radius * 1.3],
    ],
    'valve',
  )
  const { origin } = advance(inlet, radius * 2.2)
  const lid = revolve(
    { origin: add(origin, scale(UP, radius * 1.2)), direction: UP, side: inlet.side },
    [
      [radius * 0.6, radius],
      [radius * 0.4, radius * 1.3],
      [radius * 0.3, radius * 0.55],
    ],
    'valve',
    { isOutletOpen: false },
  )
  return { ...body, solids: [...body.solids, lid] }
}

/** Раструб: манжета, валик уплотнения и кромка. */
const socket = (radius: number): Section[] => [
  [radius * 0.5, radius * 1.27],
  [radius * 0.5, radius * 1.4],
  [radius * 0.35, radius * 1.27],
]

function straight(
  inlet: Frame,
  sections: Section[],
  material: Material,
  options?: { isOutletOpen: boolean },
): Construction {
  return {
    solids: [revolve(inlet, sections, material, options)],
    outlet: advance(inlet, totalLength(sections)),
  }
}

const ARC_STEPS = 8

/** Точки изгиба. Ось поворачивает в сторону side вокруг центра, который лежит с этой же стороны. */
function arc(inlet: Frame, angle: number, length: number): Frame[] {
  const radius = length / angle
  const center = add(inlet.origin, scale(inlet.side, radius))
  return Array.from({ length: ARC_STEPS + 1 }, (_, step) => {
    const turned = turn(inlet, (angle * step) / ARC_STEPS)
    return { ...turned, origin: add(center, scale(turned.side, -radius)) }
  })
}

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180
