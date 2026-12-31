import type { Locator, Page } from '@playwright/test'
import { shop } from '../src/shared/shop/shop'

/** The heading of Home: the slogan of the shop, in English. */
export const homeTitle = shop.slogan.map((line) => (typeof line === 'string' ? line : line.en)).join(' ')

/** Fills in the development form of the sign-in page, which has to be open. */
export async function signIn(page: Page, { email = 'e2e@example.com', name = 'E2E User', isAdmin = false } = {}): Promise<void> {
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Name', { exact: true }).fill(name)
  if (isAdmin) await page.getByRole('checkbox', { name: 'Administrator' }).click()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

/** The colour behind an element: the nearest background that is not transparent. */
export function effectiveBackground(locator: Locator): Promise<string> {
  return locator.evaluate((element) => {
    for (let parent: Element | null = element; parent; parent = parent.parentElement) {
      const { backgroundColor } = getComputedStyle(parent)
      if (backgroundColor !== 'rgba(0, 0, 0, 0)') return backgroundColor
    }
    return 'none'
  })
}

/** The contrast between the ring around the element that has the focus and the colour behind that element, or 0 without a ring. */
export function focusRingContrast(focused: Locator): Promise<number> {
  return focused.evaluate((element) => {
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(element)
    if (outlineStyle === 'none' || parseFloat(outlineWidth) < 2) return 0
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const luminance = () => {
      const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    const paint = (colour: string) => {
      context.fillStyle = colour
      context.fillRect(0, 0, 1, 1)
    }
    let parent = element.parentElement!
    while (parent.parentElement && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement
    paint(getComputedStyle(parent).backgroundColor)
    const behind = luminance()
    // On top of it, as a ring may let it through.
    paint(outlineColor)
    const ring = luminance()
    return (Math.max(ring, behind) + 0.05) / (Math.min(ring, behind) + 0.05)
  })
}

/** The texts inside an element that can be seen: not those that are there for a screen reader only. */
export function seenTexts(locator: Locator): Promise<string[]> {
  return locator.evaluate((root) => {
    const isSeen = (element: Element | null): boolean => {
      if (!element?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false
      for (let parent: Element | null = element; parent; parent = parent.parentElement) {
        const { width, height } = parent.getBoundingClientRect()
        if (width <= 1 || height <= 1) return false
        if (parent === root) return true
      }
      return true
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const texts: string[] = []
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent!.trim()
      if (text && isSeen(walker.currentNode.parentElement)) texts.push(text)
    }
    return texts
  })
}

/**
 * The texts that are cut off, outside the screen or on top of another one, inside `root`. A text for a screen reader only does not count.
 * Down a page one may scroll, so there only what an element hides counts.
 */
export function unreadableTexts(root: Locator): Promise<string[]> {
  return root.evaluate((top) => {
    const problems: string[] = []
    const seen: { text: string; boxes: DOMRect[] }[] = []
    const walker = document.createTreeWalker(top, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      const text = node.textContent!.trim()
      const parent = node.parentElement!
      if (!text || !parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const boxes = [...range.getClientRects()].filter(({ width, height }) => width > 1 && height > 1)
      const ancestors: Element[] = []
      for (let element: Element | null = parent; element; element = element.parentElement) ancestors.push(element)
      const isForScreenReader = ancestors.some((element) => {
        const { width, height } = element.getBoundingClientRect()
        return (width <= 1 || height <= 1) && getComputedStyle(element).overflow !== 'visible'
      })
      if (boxes.length === 0 || isForScreenReader) continue
      const isCut = boxes.some((box) =>
        ancestors.some((element) => {
          const { overflowX, overflowY } = getComputedStyle(element)
          const frame = element.getBoundingClientRect()
          const hidesSideways = overflowX !== 'visible' && (box.left < frame.left - 1 || box.right > frame.right + 1)
          // The box of a text is a little higher than its letters.
          const hidesBelow = ['hidden', 'clip'].includes(overflowY) && (box.top < frame.top - 4 || box.bottom > frame.bottom + 4)
          return hidesSideways || hidesBelow
        }),
      )
      if (isCut) problems.push(`cut off: ${text}`)
      if (boxes.some((box) => box.left < 0 || box.right > innerWidth)) problems.push(`outside the screen: ${text}`)
      for (const other of seen) {
        const overlaps = boxes.some((a) =>
          other.boxes.some((b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6),
        )
        if (overlaps) problems.push(`on top of each other: ${other.text} / ${text}`)
      }
      seen.push({ text, boxes })
    }
    // What is typed or suggested in a field is no text node.
    for (const field of top.querySelectorAll('input')) {
      if (field.checkVisibility() && field.getBoundingClientRect().width > 1 && field.scrollWidth > field.clientWidth + 1)
        problems.push(`cut off in its field: ${field.value || field.placeholder}`)
    }
    return problems
  })
}

/** What one can use on a page, but is smaller than a finger: 44 × 44 pixels. */
export function tooSmallToTouch(page: Page): Promise<string[]> {
  return page.locator('main a, main button').evaluateAll((controls) =>
    controls
      .map((control) => ({ name: control.textContent!.trim(), ...(control.getBoundingClientRect().toJSON() as DOMRect) }))
      .filter(({ width, height }) => width < 44 || height < 44)
      .map(({ name, width, height }) => `${name}: ${width} × ${height}`),
  )
}

interface Colours {
  /** Every text in a colour of the shop, or on one; with `everyText` all the others too. */
  texts: { text: string; contrast: number }[]
  /** The icons of the items in the menu. */
  icons: { item: string; colour: string; contrast: number }[]
}

/** The contrast of what is on the page, as the browser mixes the colours. */
export function measureColours(page: Page, { everyText = false } = {}): Promise<Colours> {
  return page.evaluate((everyText) => {
    type Layer = { colour: string; opacity: number }
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    // Lets the browser mix the layers, whatever notation a colour has.
    const paint = (...layers: Layer[]) => {
      context.clearRect(0, 0, 1, 1)
      for (const { colour, opacity } of layers) {
        context.globalAlpha = opacity
        context.fillStyle = colour
        context.fillRect(0, 0, 1, 1)
      }
      return [...context.getImageData(0, 0, 1, 1).data]
    }
    const solid = (colour: string): Layer => ({ colour, opacity: 1 })
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    const contrast = (one: number[], other: number[]) => {
      const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a)
      return (light! + 0.05) / (dark! + 0.05)
    }
    const root = getComputedStyle(document.documentElement)
    const colours = (...names: string[]) => names.map((name) => String(paint(solid(root.getPropertyValue(name).trim()))))
    // Of both modes: the menu has the colours of dark mode in light mode too.
    const ofTheShop = colours(
      '--color-shop-primary-500',
      '--color-shop-primary-400',
      '--color-shop-secondary-500',
      '--color-shop-secondary-400',
      '--shop-background',
      '--shop-background-end',
      '--shop-menu-background',
      '--shop-card',
    )
    // Refusals, warnings and the status of an order: SHOP:BR4 does not cover them.
    const withMeaning = colours('--ui-error', '--ui-warning', '--ui-success', '--ui-info')

    /** What is behind the content of an element, from the bottom up, and how much of the content shows. */
    const behind = (element: Element) => {
      const chain: Element[] = []
      for (let parent: Element | null = element; parent; parent = parent.parentElement) chain.unshift(parent)
      let opacity = 1
      let layers: Layer[] = [solid('white')]
      let onGradient = false
      for (const parent of chain) {
        const style = getComputedStyle(parent)
        opacity *= Number(style.opacity)
        const layer = { colour: style.backgroundColor, opacity }
        if (style.backgroundImage.includes('gradient')) {
          onGradient = true
          layers = []
        } else if (paint(layer)[3] === 255) {
          onGradient = false
          layers = [layer]
        } else layers.push(layer)
      }
      // On the gradient of the sign-in page, the end where the text is harder to read counts.
      const ends = ['--shop-background', '--shop-background-end'].map((name) => solid(root.getPropertyValue(name).trim()))
      return { opacity, layers, stacks: onGradient ? ends.map((end) => [end, ...layers]) : [layers], onGradient }
    }

    const texts: Colours['texts'] = []
    for (const element of document.querySelectorAll<HTMLElement>('body *')) {
      const isInput = element instanceof HTMLInputElement && !['checkbox', 'radio', 'hidden'].includes(element.type)
      const text = isInput
        ? element.value || element.placeholder
        : [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent!.trim()).join('')
      const { width, height } = element.getBoundingClientRect()
      const isSeen = element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && width > 1 && height > 1
      if (!text || !isSeen || element.matches('script, style')) continue
      const { color } = getComputedStyle(element, isInput && !element.value ? '::placeholder' : undefined)
      const { opacity, layers, stacks, onGradient } = behind(element)
      const painted = String(paint(solid(color)))
      const isShop = onGradient || ofTheShop.includes(painted) || layers.some((layer) => ofTheShop.includes(String(paint(layer))))
      if ((!isShop && !everyText) || withMeaning.includes(painted)) continue
      const lowest = Math.min(...stacks.map((stack) => contrast(paint(...stack), paint(...stack, { colour: color, opacity }))))
      texts.push({ text, contrast: Math.round(lowest * 100) / 100 })
    }

    const icons: Colours['icons'] = []
    for (const link of document.querySelectorAll<HTMLElement>('nav[aria-label="Main"] a')) {
      if (!link.checkVisibility()) continue
      // An icon is drawn as a shape filled with the colour of its text.
      const icon = link.firstElementChild!
      const { color } = getComputedStyle(icon)
      const { layers } = behind(link)
      icons.push({
        item: link.children[1]!.textContent!.trim(),
        colour: paint(solid(color)).slice(0, 3).join(),
        contrast: contrast(paint(...layers), paint(...layers, solid(color))),
      })
    }
    return { texts, icons }
  }, everyText)
}
