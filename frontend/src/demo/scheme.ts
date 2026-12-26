import { assemble } from '../drawing/assembly'
import { buildIcon } from '../drawing/icon'
import type { Part, PartSpec } from '../drawing/parts'

/** Тип и размеры товара по номеру позиции. В рабочей системе их отдаёт каталог. */
const partSpecs: Readonly<Record<number, PartSpec>> = {
  1: { kind: 'pipe', diameter: 110, length: 3000 },
  2: { kind: 'pipe', diameter: 110, length: 2000 },
  3: { kind: 'elbow', diameter: 110, angle: 45 },
  4: { kind: 'elbow', diameter: 110, angle: 87 },
  5: { kind: 'tee', diameter: 110, branchDiameter: 110, angle: 45 },
  6: { kind: 'coupling', diameter: 110 },
  7: { kind: 'cap', diameter: 110 },
  8: { kind: 'pipe', diameter: 160, length: 3000 },
  9: { kind: 'valve', diameter: 110 },
  10: { kind: 'tee', diameter: 160, branchDiameter: 110, angle: 45 },
}

export const partIcons: ReadonlyMap<number, Part> = new Map(
  Object.entries(partSpecs).map(([itemId, spec]) => [Number(itemId), buildIcon(spec)]),
)

/**
 * В заявке нет сведений о том, что к чему присоединяется. Соединения придуманы для демонстрации,
 * поэтому чертёж условный: он показывает состав заявки, а не проект объекта.
 */
export const scheme = assemble(
  {
    itemId: 8,
    next: {
      itemId: 10,
      next: { itemId: 8 },
      branch: {
        itemId: 3,
        next: {
          itemId: 9,
          next: {
            itemId: 6,
            next: {
              itemId: 1,
              next: {
                itemId: 2,
                next: { itemId: 5, next: { itemId: 7 }, branch: { itemId: 4, isUpright: true } },
              },
            },
          },
        },
      },
    },
  },
  partSpecs,
)
