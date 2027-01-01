import { expect, test, type Page } from '@playwright/test'
import { effectiveBackground, homeTitle, measureColours, seenTexts, signIn } from './testing'

// What only a real browser can show of the menu: places, sizes, colours, motion and the keyboard. Its items are in src/app/AppMenu.test.ts.

const PHONE = { width: 375, height: 667 }
const menu = (page: Page) => page.getByRole('navigation', { name: 'Main' })
const home = (page: Page) => page.getByRole('heading', { name: homeTitle })
const openButton = (page: Page) => page.getByRole('button', { name: 'Open navigation' })
const sidebarButton = (page: Page) => page.getByRole('button', { name: 'Show names in the sidebar' })

async function openHome(page: Page): Promise<void> {
  await page.goto('/')
  await expect(home(page)).toBeVisible()
}

async function signInAt(page: Page, name = 'Alice Martin', isAdmin = false): Promise<void> {
  await page.goto('/sign-in')
  await signIn(page, { email: 'e2e-menu@example.com', name, isAdmin })
  await expect(home(page)).toBeVisible()
}

/** Opens the menu of a small screen, and waits until it has arrived. */
async function openMenu(page: Page) {
  await openButton(page).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect.poll(async () => (await dialog.boundingBox())?.x).toBe(0)
  return dialog
}

test.describe('the sidebar', () => {
  test('NAV_ANY_MNU_HP_005: is full, then shows icons only, also after loading the page again', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await openHome(page)
    const sidebar = page.getByRole('complementary')
    expect(await seenTexts(sidebar)).toEqual(['Welcome!', 'Sign in', 'Shop', 'Home', 'Menu', 'My bag', 'Articles'])
    const full = (await sidebar.boundingBox())!
    expect(full.x).toBe(0)

    await sidebarButton(page).click()
    await expect.poll(() => seenTexts(sidebar)).toEqual([])
    await expect.poll(async () => (await sidebar.boundingBox())!.width).toBeLessThan(full.width / 2)
    await expect(menu(page).getByRole('link')).toHaveCount(4)

    await page.reload()
    await expect(home(page)).toBeVisible()
    expect(await seenTexts(sidebar)).toEqual([])
    expect((await sidebar.boundingBox())!.width).toBeLessThan(full.width / 2)
  })

  for (const { width, isSidebar } of [
    { width: 1024, isSidebar: true },
    { width: 1023, isSidebar: false },
  ]) {
    test(`NAV_ANY_MNU_BR_003: at ${width} pixels the menu is ${isSidebar ? 'a sidebar' : 'hidden, behind its button'}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await openHome(page)
      await expect(menu(page)).toBeVisible({ visible: isSidebar })
      await expect(sidebarButton(page)).toBeVisible({ visible: isSidebar })
      await expect(openButton(page)).toBeVisible({ visible: !isSidebar })
      if (isSidebar) {
        const sidebar = (await page.getByRole('complementary').boundingBox())!
        expect(sidebar.x).toBe(0)
        expect((await home(page).boundingBox())!.x).toBeGreaterThanOrEqual(sidebar.width)
      }
    })
  }

  test('NAV_ANY_MNU_BR_007: an icon tells its name when it is pointed at, or reached with the keyboard', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('tpdtemplate.sidebar-narrow', 'true'))
    await signInAt(page)
    const sidebar = page.getByRole('complementary')
    const names = ['Home', 'Menu', 'My bag', 'Articles', 'My orders']
    // The part of the tooltip that can be seen: its role is on a copy for the screen reader.
    const expectTooltip = async (name: string) => {
      await expect(page.getByRole('tooltip')).toHaveText([name])
      const box = page.getByRole('tooltip').locator('..')
      await expect.poll(() => seenTexts(box)).toEqual([name])
      expect((await box.boundingBox())!.x).toBeGreaterThanOrEqual((await sidebar.boundingBox())!.width - 12)
    }

    for (const name of names) {
      const link = menu(page).getByRole('link', { name })
      await expect(link).toHaveAccessibleName(name)
      // In small steps, as a hand moves: a jump from one icon to the next is a single event, which counts as leaving the first one.
      const { x, y, width, height } = (await link.boundingBox())!
      await page.mouse.move(x + width / 2, y + height / 2, { steps: 10 })
      await expectTooltip(name)
    }
    await page.mouse.move(800, 600)
    await expect(page.getByRole('tooltip')).toHaveCount(0)

    await page.getByRole('complementary').getByRole('button', { name: 'Alice Martin' }).focus()
    for (const name of names) {
      await page.keyboard.press('Tab')
      await expect(menu(page).getByRole('link', { name })).toBeFocused()
      await expectTooltip(name)
    }
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`NAV_ANY_MNU_BR_008: the icons can be seen in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      // An administrator has every item.
      await signInAt(page, 'Alice Martin', true)
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
      const links = menu(page).getByRole('link')
      const expectHeights = async () => {
        for (const link of await links.all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48)
      }

      // Each item is the current one once.
      const names = ['Home', 'Menu', 'My bag', 'Articles', 'My orders', 'Site settings']
      for (const name of names) {
        await menu(page).getByRole('link', { name }).click()
        await expect(menu(page).getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
        await page.mouse.move(800, 600)
        const { icons } = await measureColours(page)
        expect(icons.map(({ item }) => item)).toEqual(names)
        expect(new Set(icons.map(({ colour }) => colour)).size).toBe(names.length)
        expect(icons.filter(({ contrast }) => contrast < 3)).toEqual([])
      }
      await expectHeights()
      // #2B1D14 in both modes: SHOP, Inputs.
      expect(await effectiveBackground(menu(page))).toBe('rgb(43, 29, 20)')
      await sidebarButton(page).click()
      await expect.poll(() => seenTexts(menu(page))).toEqual([])
      await expectHeights()
    })
  }
})

test.describe('the account', () => {
  const longName = 'Maximiliane Alexandra von Hohenstein-Wittelsbach'

  for (const isNarrow of [false, true]) {
    test(`NAV_ANY_MNU_PM_004: signing out with the keyboard, the sidebar ${isNarrow ? 'narrow' : 'full'}`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('tpdtemplate.sidebar-narrow', String(value)), isNarrow)
      await signInAt(page, longName)
      const sidebar = page.getByRole('complementary')
      const { width } = (await sidebar.boundingBox())!
      const account = sidebar.getByRole('button', { name: longName })
      const line = (await account.boundingBox())!
      expect(line.x + line.width).toBeLessThanOrEqual(width)

      await account.press('Enter')
      const accountMenu = page.getByRole('menu')
      await expect(accountMenu).toContainText('e2e-menu@example.com')
      // Full, it is as wide as the line that it belongs to. Narrow, it is beside the sidebar.
      await expect.poll(async () => Math.round((await accountMenu.boundingBox())![isNarrow ? 'x' : 'width'])).toBeGreaterThanOrEqual(Math.floor(isNarrow ? width : line.width))
      await page.keyboard.press('Escape')
      await expect(accountMenu).toBeHidden()
      await expect(account).toBeFocused()

      await account.press('Enter')
      await expect(page.getByRole('menuitem', { name: 'My settings' })).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(sidebar.getByRole('link', { name: 'Sign in' })).toBeVisible()
    })
  }
})

test.describe('the menu on a phone', () => {
  test.use({ viewport: PHONE })

  test('NAV_ANY_MNU_BR_004: closes with its button, also on a very small screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openHome(page)
    const dialog = await openMenu(page)
    const close = page.getByRole('button', { name: 'Close navigation' })
    const box = (await close.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual((await dialog.boundingBox())!.width)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    await close.click()
    await expect(dialog).toBeHidden()
    await expect(openButton(page)).toBeFocused()
  })

  test('NAV_ANY_MNU_HP_006: comes in from the left, in front of a page that cannot be used', async ({ page }) => {
    // Always full, also for whoever made the sidebar narrow.
    await page.addInitScript(() => localStorage.setItem('tpdtemplate.sidebar-narrow', 'true'))
    await openHome(page)
    await expect(menu(page)).toBeHidden()
    const button = (await openButton(page).boundingBox())!
    const shopName = (await page.getByRole('banner').getByText('Coffee Shop').boundingBox())!
    expect(Math.abs(shopName.x - (button.x + button.width))).toBeLessThanOrEqual(16)
    const colourSwitch = (await page.getByRole('button', { name: /^Switch to (light|dark) mode$/ }).boundingBox())!
    const mode = await page.locator('html').getAttribute('class')

    const dialog = await openMenu(page)
    expect(await seenTexts(dialog)).toEqual(expect.arrayContaining(['Welcome!', 'Sign in', 'Shop', 'Home', 'Menu', 'My bag', 'Articles']))
    expect((await dialog.boundingBox())!.width).toBeLessThan(PHONE.width)
    // Neither with the keyboard...
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true)
    }
    // ...nor with a tap on something of the page.
    await page.mouse.click(colourSwitch.x + colourSwitch.width / 2, colourSwitch.y + colourSwitch.height / 2)
    await expect(dialog).toBeHidden()
    expect(await page.locator('html').getAttribute('class')).toBe(mode)
  })

  for (const { action, act } of [
    { action: 'choosing Home', act: (page: Page) => menu(page).getByRole('link', { name: 'Home' }).click() },
    { action: 'a tap beside it', act: (page: Page) => page.mouse.click(365, 400) },
    { action: 'Escape', act: (page: Page) => page.keyboard.press('Escape') },
  ]) {
    test(`NAV_ANY_MNU_BR_004: closes with ${action}`, async ({ page }) => {
      await openHome(page)
      const dialog = await openMenu(page)
      await act(page)
      await expect(dialog).toBeHidden()
      await expect(menu(page)).toBeHidden()
      await expect(home(page)).toBeVisible()
      expect(new URL(page.url()).pathname).toBe('/')
    })
  }

  test('NAV_ANY_MNU_BR_005: closes when another page is chosen', async ({ page }) => {
    await signInAt(page)
    const dialog = await openMenu(page)
    await menu(page).getByRole('link', { name: 'My orders' }).click()
    await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()
    await expect(dialog).toBeHidden()
  })

  test('NAV_ANY_MNU_BR_009: takes the keyboard when it opens, and gives it back to its button', async ({ page }) => {
    await openHome(page)
    for (let i = 0; i < 5 && !(await openButton(page).evaluate((button) => button === document.activeElement)); i++) {
      await page.keyboard.press('Tab')
    }
    await expect(openButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(openButton(page)).toBeFocused()
  })
})

test.describe('less motion', () => {
  /** Clicks a button, and notes each state that an element has during the half second after it. */
  const statesAfterClick = (page: Page, buttonName: string, selector: string) =>
    page.evaluate(
      async ([name, target]) => {
        const button = [...document.querySelectorAll<HTMLElement>('button')].find(
          (element) => element.getAttribute('aria-label') === name && element.checkVisibility(),
        )!
        const states: string[] = []
        button.click()
        for (const start = performance.now(); performance.now() - start < 500; ) {
          await new Promise(requestAnimationFrame)
          const element = document.querySelector(target!)
          const { x, width } = element?.getBoundingClientRect() ?? {}
          const state = element ? `x ${x}, width ${width}, opacity ${getComputedStyle(element).opacity}` : 'gone'
          if (states.at(-1) !== state) states.push(state)
        }
        return states
      },
      [buttonName, selector],
    )

  test('NAV_ANY_MNU_BR_010: the sidebar changes its width at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openHome(page)
    const width = async () => (await page.getByRole('complementary').boundingBox())!.width
    const full = await width()
    const states = await statesAfterClick(page, 'Show names in the sidebar', 'aside')
    expect(states).toEqual([`x 0, width ${await width()}, opacity 1`])
    expect(await width()).toBeLessThan(full)
    expect(await statesAfterClick(page, 'Show names in the sidebar', 'aside')).toEqual([`x 0, width ${full}, opacity 1`])
  })

  test('NAV_ANY_MNU_BR_010: the menu on a phone is there and gone at once', async ({ page }) => {
    await page.setViewportSize(PHONE)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openHome(page)
    const opening = await statesAfterClick(page, 'Open navigation', '[role="dialog"]')
    expect(opening).toEqual([expect.stringMatching(/^x 0, width \d+(\.\d+)?, opacity 1$/)])
    expect(await statesAfterClick(page, 'Close navigation', '[role="dialog"]')).toEqual(['gone'])
  })
})

test.describe('the bag', () => {
  test('NAV_ANY_MNU_EC_001: shows the units of the other lines while the quantity of one line is empty', async ({ page }) => {
    await signInAt(page)
    const bag = menu(page).getByRole('link', { name: 'My bag' })
    const add = (product: string) => page.getByRole('button', { name: `Add ${product}` }).click()
    await menu(page).getByRole('link', { name: 'Menu' }).click()
    await add('Croissant bơ')
    await add('Brownie')
    await add('Brownie')
    await expect(bag).toHaveText(/^My bag\s*3$/)

    // Only the real field shows what it leaves behind when somebody empties it.
    await bag.click()
    const quantity = page.getByLabel('Quantity of Croissant bơ')
    await quantity.fill('')
    await quantity.press('Tab')
    await expect(quantity).not.toBeFocused()
    await expect(quantity).toHaveValue('')
    await expect(bag).toHaveText(/^My bag\s*2$/)

    await sidebarButton(page).click()
    await expect(bag).toHaveText(/^My bag\s*not empty$/)
    // The text is for a screen reader. The dot around it is what can be seen.
    const dot = (await bag.getByText('not empty').locator('..').boundingBox())!
    expect(Math.min(dot.width, dot.height)).toBeGreaterThan(4)
    await sidebarButton(page).click()

    await menu(page).getByRole('link', { name: 'Menu' }).click()
    await add('Croissant bơ')
    await expect(bag).toHaveText(/^My bag\s*3$/)
    await bag.click()
    await expect(quantity).toHaveValue('1')
  })

  test('NAV_ANY_MNU_EC_001: shows neither a number nor a dot when the quantity of the only line is empty', async ({ page }) => {
    await signInAt(page)
    const bag = menu(page).getByRole('link', { name: 'My bag' })
    await menu(page).getByRole('link', { name: 'Menu' }).click()
    await page.getByRole('button', { name: 'Add Croissant bơ' }).click()
    await expect(bag).toHaveText(/^My bag\s*1$/)

    await bag.click()
    const quantity = page.getByLabel('Quantity of Croissant bơ')
    await quantity.fill('')
    await quantity.press('Tab')
    await expect(quantity).not.toBeFocused()
    await expect(quantity).toHaveValue('')
    await expect(bag).toHaveText('My bag')
    await sidebarButton(page).click()
    await expect.poll(() => seenTexts(menu(page))).toEqual([])
    await expect(bag).toHaveText('My bag')
  })
})

test.describe('the end of a sign-in', () => {
  test('NAV_ANY_MNU_PM_004: signing out leads to Home, as a visitor', async ({ page }) => {
    await page.goto('/orders')
    await signIn(page, { email: 'e2e-signout@example.com' })
    await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()

    await page.getByRole('button', { name: 'E2E User' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(home(page)).toBeVisible()
    expect(new URL(page.url()).pathname).toBe('/')
    await expect(page.getByText('Welcome!')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
    await expect(menu(page).getByRole('link', { name: 'My orders' })).toHaveCount(0)
  })

  test.describe('when the API refuses a sign-in that looks valid', () => {
    /** Alice is signed in and looks at Home. From now on the API answers 401. */
    async function expire(page: Page): Promise<void> {
      const known = page.waitForResponse(/\/api\/v1\/users\/me/)
      await signInAt(page)
      await known
      await page.route(/\/api\/v1\//, (route) => route.fulfill({ status: 401 }))
    }

    for (const { name, url, title } of [
      { name: 'Home', url: '/', title: homeTitle },
      { name: 'an address that is unknown', url: '/tea/ceremony', title: 'Page not found' },
    ]) {
      test(`NAV_ANY_MNU_PM_005: ${name} shows a visitor`, async ({ page }) => {
        await expire(page)
        const refused = page.waitForResponse((response) => response.status() === 401)
        await page.goto(url)
        await refused
        // Another page would have arrived by then.
        await page.waitForLoadState('networkidle')
        await expect(page.getByRole('heading', { name: title })).toBeVisible()
        expect(new URL(page.url()).pathname).toBe(url)
        expect(await seenTexts(page.getByRole('complementary'))).toEqual(['Welcome!', 'Sign in', 'Shop', 'Home', 'Menu', 'My bag', 'Articles'])
      })
    }

    for (const { name, open } of [
      { name: 'opened', open: (page: Page) => page.goto('/orders') },
      { name: 'chosen in the menu', open: (page: Page) => menu(page).getByRole('link', { name: 'My orders' }).click() },
    ]) {
      test(`NAV_ANY_MNU_PM_005: her orders, ${name}, ask for a sign-in and come back after it`, async ({ page }) => {
        await expire(page)
        await open(page)
        await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

        await page.unroute(/\/api\/v1\//)
        await signIn(page, { email: 'e2e-menu@example.com' })
        await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()
      })
    }

    // On a slow connection the answer to the page that she leaves can arrive while the page that she chose is still loading.
    for (const { from, item, file, title } of [
      { from: '/', item: 'My orders', file: /\/OrdersPage[.-]/, title: 'Sign in' },
      { from: '/orders', item: 'Home', file: /\/HomePage[.-]/, title: homeTitle },
    ]) {
      test(`NAV_ANY_MNU_PM_005: refused on ${from} while ${item} is loading: shows ${title === homeTitle ? 'Home' : title}`, async ({ page }) => {
        await signInAt(page)
        let refuse = () => {}
        let load = () => {}
        const mayRefuse = new Promise<void>((resolve) => (refuse = resolve))
        const mayLoad = new Promise<void>((resolve) => (load = resolve))
        await page.route(/\/api\/v1\//, async (route) => {
          await mayRefuse
          await route.fulfill({ status: 401 })
        })
        await page.route(file, async (route) => {
          await mayLoad
          await route.continue()
        })
        await page.goto(from)
        const loading = page.waitForRequest(file)
        await menu(page).getByRole('link', { name: item }).click()
        await loading
        const refused = page.waitForResponse((response) => response.status() === 401)
        refuse()
        await refused
        // The page has dealt with the refusal: she is a visitor.
        await expect(page.getByRole('button', { name: 'Alice Martin' })).toBeHidden()
        load()
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
      })
    }

    // The other ways in which a chosen page does not arrive are in src/app/expiredSignIn.test.ts.
    test('NAV_ANY_MNU_PM_005: refused on /orders after Home did not load: shows Sign in', async ({ page }) => {
      await signInAt(page)
      let refuse = () => {}
      const mayRefuse = new Promise<void>((resolve) => (refuse = resolve))
      await page.route(/\/api\/v1\//, async (route) => {
        await mayRefuse
        await route.fulfill({ status: 401 })
      })
      const homeFile = /\/HomePage[.-]/
      await page.route(homeFile, (route) => route.abort())
      await page.goto('/orders')
      const failed = page.waitForEvent('requestfailed', (request) => homeFile.test(request.url()))
      await menu(page).getByRole('link', { name: 'Home' }).click()
      await failed
      await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()
      refuse()
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

      await page.unroute(/\/api\/v1\//)
      await signIn(page, { email: 'e2e-menu@example.com' })
      await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()
    })
  })

  // Quick guide of the front end, section 2. Everything happens in one tab without loading the page again: that would empty it anyway.
  test('nothing of one user is shown to the next one', async ({ page }) => {
    const run = Date.now()
    const item = (name: string) => menu(page).getByRole('link', { name })
    const add = page.getByRole('button', { name: 'Add Croissant bơ' })
    const sidebar = page.getByRole('complementary')

    // Alice is an administrator, has an order, and has something in her bag again.
    await page.goto('/sign-in')
    await signIn(page, { email: `e2e-alice-${run}@example.com`, name: 'Alice', isAdmin: true })
    await expect(sidebar.getByText('Administrator')).toBeVisible()
    await item('Menu').click()
    await add.click()
    await item('My bag').click()
    await page.getByLabel('Full name').fill('Alice')
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Place order' }).click()
    const orderTitle = page.getByRole('heading', { name: /^Order / })
    await expect(orderTitle).toBeVisible()
    const number = (await orderTitle.textContent())!.replace('Order ', '').trim()
    // Gives the stock back. A cancelled order stays in the list.
    await page.getByRole('button', { name: 'Cancel order' }).click()
    await expect(page.getByText('Cancelled')).toBeVisible()
    await item('Menu').click()
    await add.click()
    await expect(item('My bag')).toHaveText(/^My bag\s*1$/)
    await item('My orders').click()
    const order = page.getByRole('link', { name: number })
    await expect(order).toBeVisible()

    await page.getByRole('button', { name: 'Alice' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(home(page)).toBeVisible()
    await expect(item('My bag')).toHaveText('My bag')

    // The API answers Bob only when it is told to: until then the page has nothing but what it kept.
    let answer = () => {}
    const mayAnswer = new Promise<void>((resolve) => (answer = resolve))
    await page.route(/\/api\/v1\/(users\/me|orders\?)/, async (route) => {
      await mayAnswer
      await route.continue()
    })
    await page.getByRole('link', { name: 'Sign in' }).click()
    await signIn(page, { email: `e2e-bob-${run}@example.com`, name: 'Bob' })
    const expectNothingOfAlice = async () => {
      await expect(page.getByRole('button', { name: 'Bob' })).toBeVisible()
      expect(await seenTexts(sidebar)).toEqual(['B', 'Bob', 'Shop', 'Home', 'Menu', 'My bag', 'Articles', 'My account', 'My orders'])
      expect(await order.count()).toBe(0)
    }
    await expect(home(page)).toBeVisible()
    await expectNothingOfAlice()
    await item('My orders').click()
    await expect(page.getByRole('heading', { name: 'My orders' })).toBeVisible()
    await expectNothingOfAlice()

    answer()
    await expect(page.getByText('You have no orders yet.')).toBeVisible()
    await expectNothingOfAlice()
    await item('My bag').click()
    await expect(page.getByText('Nothing here yet.')).toBeVisible()
  })
})

test('NAV_ANY_MNU_BR_011: another page starts at its top, and going back returns to the place', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 })
  const scrolled = () => page.evaluate(() => scrollY)
  await page.goto('/first-visit')
  await page.getByRole('button', { name: 'Visit us' }).click()
  await expect.poll(scrolled).toBeGreaterThan(300)
  const place = await scrolled()
  await menu(page).getByRole('link', { name: 'Menu' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Menu' })).toBeVisible()
  await expect.poll(scrolled).toBe(0)
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Watch the fish' })).toBeAttached()
  await expect.poll(scrolled).toBe(place)
})

for (const { from, moves } of [
  { from: 1, moves: false },
  { from: 2, moves: true },
]) {
  test(`NAV_ANY_MNU_BR_012: a category chosen on page ${from} of the list ${moves ? 'shows the list from its top' : 'does not move the page'}`, async ({ page }) => {
    const product = { description: null, picture: null, canBeOrdered: true, stockQuantity: null, price: 30_000, currency: 'VND' }
    const items = Array.from({ length: 12 }, (_, index) => ({ ...product, productId: index + 1, sku: `D-${index + 1}`, name: `Drink ${index + 1}` }))
    await page.route(/\/api\/v1\/products\?/, (route) => {
      const currentPage = Number(new URL(route.request().url()).searchParams.get('page'))
      return route.fulfill({ json: { currentPage, totalItems: 24, totalPages: 2, items } })
    })
    await page.setViewportSize({ width: 1100, height: 700 })
    await page.goto(`/products?page=${from}`)
    const first = page.getByRole('article').first()
    await expect(first).toBeVisible()
    await page.mouse.move(700, 400)
    await page.mouse.wheel(0, 60)
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(60)
    const header = (await page.getByRole('banner').boundingBox())!
    /** How far the first product is below the top of the page. */
    const distance = async () => (await first.boundingBox())!.y - header.y - header.height
    const before = await distance()
    expect(before).toBeGreaterThan(50)

    await page.getByRole('group').getByRole('button', { name: 'Trà trái cây', exact: true }).click()
    await expect(page).toHaveURL(/\/products\?categoryId=[^&]+$/)
    if (moves) {
      await expect.poll(distance).toBeLessThan(50)
      expect(await distance()).toBeGreaterThanOrEqual(0)
    } else {
      // Long enough for a page that would move.
      await page.waitForTimeout(500)
      expect(await distance()).toBe(before)
    }
  })
}
