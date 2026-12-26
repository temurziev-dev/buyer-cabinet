import { describe, expect, it } from 'vitest'
import { assemble, partNear, type Joint } from './assembly'
import { centerOf, START } from './geometry'
import { buildPart, type PartSpec } from './parts'

const PIPE = 1
const TEE = 2
const ELBOW = 3
const specs = {
  [PIPE]: { kind: 'pipe', diameter: 110, length: 1000 },
  [TEE]: { kind: 'tee', diameter: 160, branchDiameter: 110, angle: 45 },
  [ELBOW]: { kind: 'elbow', diameter: 110, angle: 90 },
} satisfies Record<number, PartSpec>

function draw(root: Joint, itemId: number) {
  const part = assemble(root, specs).parts.find((candidate) => candidate.itemId === itemId)
  if (!part) throw new Error(`Детали ${itemId} нет на чертеже`)
  return part
}

const near = (...vector: number[]) => vector.map((value): unknown => expect.closeTo(value))

describe('соединение деталей', () => {
  it('следующая деталь встаёт на выход предыдущей', () => {
    const pipe = buildPart(specs[PIPE], START)
    const tee = draw({ itemId: PIPE, next: { itemId: TEE } }, TEE)
    expect(tee).toMatchObject(buildPart(specs[TEE], pipe.outlet))
  })

  it('деталь из ответвления встаёт на боковой выход тройника', () => {
    const { branch } = buildPart(specs[TEE], START)
    const pipe = draw({ itemId: TEE, branch: { itemId: PIPE } }, PIPE)
    expect(branch).toBeDefined()
    expect(pipe).toMatchObject(buildPart(specs[PIPE], branch ?? START))
  })

  it('тройник ведёт основную трубу прямо, а боковую под углом', () => {
    const { outlet, branch } = buildPart(specs[TEE], START)
    expect(outlet.direction).toEqual(near(0, 1, 0))
    expect(branch?.direction).toEqual(near(-Math.SQRT1_2, Math.SQRT1_2, 0))
  })

  it('отвод поворачивает вбок, а поставленный вертикально вверх', () => {
    const elbow = draw({ itemId: ELBOW }, ELBOW)
    const uprightElbow = draw({ itemId: ELBOW, isUpright: true }, ELBOW)
    expect(elbow.outlet.direction).toEqual(near(-1, 0, 0))
    expect(uprightElbow.outlet.direction).toEqual(near(0, 0, 1))
  })

  it('без описания детали чертёж не собирается', () => {
    expect(() => assemble({ itemId: 99 }, specs)).toThrow(/позиции 99/)
  })
})

it('детали рисуются от дальних к ближним', () => {
  const { parts } = assemble(
    { itemId: PIPE, next: { itemId: TEE, next: { itemId: PIPE }, branch: { itemId: ELBOW } } },
    specs,
  )
  const depths = parts.map((part) => part.depth)
  expect(depths).toEqual(depths.toSorted((a, b) => a - b))
})

it('рамка чертежа охватывает все детали', () => {
  const { parts, bounds } = assemble({ itemId: PIPE, next: { itemId: ELBOW } }, specs)
  for (const part of parts) {
    expect(part.bounds.left).toBeGreaterThanOrEqual(bounds.left)
    expect(part.bounds.top).toBeGreaterThanOrEqual(bounds.top)
    expect(part.bounds.right).toBeLessThanOrEqual(bounds.right)
    expect(part.bounds.bottom).toBeLessThanOrEqual(bounds.bottom)
  }
})

it('нажатие относится к ближайшей детали, а далёкое ни к какой', () => {
  const assembly = assemble({ itemId: PIPE, next: { itemId: ELBOW, isUpright: true } }, specs)
  for (const part of assembly.parts) {
    expect(partNear(assembly, centerOf(part.bounds), 60)).toBe(part)
  }
  expect(partNear(assembly, [assembly.bounds.right + 100, 0], 60)).toBeUndefined()
})
