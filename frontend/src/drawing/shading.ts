import {
  add,
  dot,
  normalize,
  rotateTowards,
  scale,
  VIEW,
  visibleNormals,
  type Vector,
} from './geometry'

type Rgb = Vector

interface Palette {
  shadow: Rgb
  body: Rgb
  highlight: Rgb
  edge: string
  inside: string
}

const palettes = {
  pipe: {
    shadow: [150, 56, 20],
    body: [255, 144, 86],
    highlight: [255, 232, 214],
    edge: '#8a3412',
    inside: '#4a1706',
  },
  fitting: {
    shadow: [134, 44, 12],
    body: [250, 126, 68],
    highlight: [255, 222, 200],
    edge: '#8a3412',
    inside: '#4a1706',
  },
  valve: {
    shadow: [44, 54, 60],
    body: [172, 188, 196],
    highlight: [245, 249, 251],
    edge: '#33434b',
    inside: '#1c2529',
  },
} as const satisfies Record<string, Palette>

export type Material = keyof typeof palettes

export const edgeColor = (material: Material): string => palettes[material].edge

export const insideColor = (material: Material): string => palettes[material].inside

const LIGHT = normalize([0.3, -0.28, 1])
/** Нормаль, которая отражает свет прямо в глаза зрителю. */
const GLARE = normalize(add(LIGHT, VIEW))

/** Цвет поверхности по её нормали: рассеянный свет и блик. */
export function shade(normal: Vector, material: Material): string {
  const { shadow, body, highlight } = palettes[material]
  const diffuse = 0.1 + 0.9 * Math.max(0, dot(normal, LIGHT))
  const glare = 0.6 * Math.max(0, dot(normal, GLARE)) ** 26
  return toHex(mix(mix(shadow, body, diffuse), highlight, glare))
}

const mix = (from: Rgb, to: Rgb, share: number): Rgb =>
  add(scale(from, 1 - share), scale(to, share))

const toHex = (color: Rgb): string =>
  `#${color.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`

export interface Gradient {
  id: string
  stops: { offset: number; color: string }[]
}

const GRADIENT_STEPS = 12

/** Как меняется цвет поперёк цилиндра, от верхнего края контура к нижнему. */
export function cylinderGradient(axis: Vector, material: Material): Gradient {
  const { front, bottom } = visibleNormals(axis)
  return {
    id: [material, ...axis.map((value) => Math.round(value * 100))].join('_'),
    stops: Array.from({ length: GRADIENT_STEPS + 1 }, (_, step) => {
      const angle = (step / GRADIENT_STEPS - 0.5) * Math.PI
      return {
        offset: (1 + Math.sin(angle)) / 2,
        color: shade(rotateTowards(front, bottom, angle), material),
      }
    }),
  }
}
