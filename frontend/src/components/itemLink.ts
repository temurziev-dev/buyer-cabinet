export const itemAnchor = (itemId: number): string => `item-${itemId}`

export const itemLink = (itemId: number): string => `#${itemAnchor(itemId)}`

/** То же, что нажатие на ссылку: повторный переход по тому же адресу тоже возвращает к строке. */
export function openItem(itemId: number): void {
  window.location.hash = itemLink(itemId)
  document.getElementById(itemAnchor(itemId))?.scrollIntoView()
}
