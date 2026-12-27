import type { Locator, Page } from '@playwright/test'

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

interface Colours {
  /** Every text in a colour of the shop, or on one. */
  texts: { text: string; contrast: number }[]
  /** The icons of the items in the menu. */
  icons: { item: string; colour: string; contrast: number }[]
}

/** The contrast of what is on the page, as the browser mixes the colours. */
export function measureColours(page: Page): Promise<Colours> {
  return page.evaluate(() => {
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
      if (!isShop || withMeaning.includes(painted)) continue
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
  })
}
