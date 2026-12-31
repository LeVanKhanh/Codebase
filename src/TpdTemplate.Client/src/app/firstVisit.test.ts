import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createToken } from '@/features/auth/testing'
import { shop } from '@/shared/shop/shop'
import { homeTitle, menuOf, open } from './testing'

// First visit in the whole client. What needs a layout, a drawing or the clock of a visitor elsewhere is in e2e/first-visit.spec.ts.

/** Intl separates a time and "AM" with a space that does not break. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ')
const scrollIntoView = vi.fn()

/** A moment at the sample shop, which is seven hours ahead of UTC. */
const atTheShop = (time: string) => new Date(`2026-01-15T${time.padStart(5, '0')}:00+07:00`)
const setClock = (now: Date) => vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now })

async function openFirstVisit({ language = 'en', ...options }: { language?: string } & Parameters<typeof open>[1] = {}) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue([language])
  const opened = await open('/first-visit', options)
  const { app } = opened
  const block = (title: string) => app.findAll('main section').find((section) => section.get('h1, h2').text() === title)!
  return { ...opened, block, textOf: (title: string) => plain(block(title).text()) }
}

beforeEach(() => {
  // jsdom does not scroll.
  scrollIntoView.mockClear()
  Element.prototype.scrollIntoView = scrollIntoView
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en'])
  return () => void vi.useRealTimers()
})

describe('First visit', () => {
  it.each([
    ['somebody not signed in', undefined, false],
    ['Alice', createToken({ name: 'Alice' }), false],
    ['Root', createToken({ name: 'Root' }), true],
  ])('VIS_ANY_PAG_HP_001: is open to %s', async (_, token, isAdmin) => {
    const { app, title } = await openFirstVisit({ token, api: { '/users/me': () => Response.json({ isAdmin }) } })
    expect(title()).toBe('Watch the fish')
    expect(app.findAll('main section').map((section) => section.get('h1, h2').text())).toEqual([
      'Watch the fish',
      'Choose a corner',
      'First time at the shop?',
      'Visit us',
    ])
    expect(document.title).toBe('First visit · Coffee Shop')
    expect(menuOf(app).current()).toEqual([])
    expect(menuOf(app).items().map((item) => item.text())).not.toContain('First visit')
  })

  it.each([
    ['somebody not signed in', undefined],
    ['Alice', createToken({ name: 'Alice' })],
  ])('VIS_ANY_PAG_HP_002, HOM_ANY_PAG_HP_004: Home leads %s to it, and Back returns', async (_, token) => {
    const { app, title, router } = await open('/', { token })
    const button = app.findAll('main section')[0]!.findAll('a').find((link) => link.text() === 'First visit')!
    await button.trigger('click')
    await vi.waitFor(() => expect(title()).toBe('Watch the fish'), { timeout: 5000 })
    expect(router.currentRoute.value.fullPath).toBe('/first-visit')
    router.back()
    await vi.waitFor(() => expect(title()).toBe(homeTitle), { timeout: 5000 })
  })

  it('VIS_ANY_PAG_HP_004: has the corners and the steps of the shop', async () => {
    const { block } = await openFirstVisit()
    const corners = block('Choose a corner').findAll('li')
    expect(corners.map((corner) => corner.get('h3').text())).toEqual([
      'A table by the pond, outdoors',
      'The reading room, air-conditioned',
      'The corner with flowers of the season',
    ])
    expect(corners.map((corner) => corner.get('p').text())).toEqual([
      'A desk right beside the planted pond. Look up from your screen and see the fish swim.',
      'There are books on the shelves. Put your phone away for a while, if you like.',
      'Each season the shop has other flowers. Now it is yellow chrysanthemums: take as many photos as you like.',
    ])
    expect(corners.map((corner) => corner.get('img').attributes('src'))).toEqual(shop.corners.map(({ picture }) => picture))
    expect(corners.map((corner) => corner.get('img').attributes('alt'))).toEqual([
      'A wooden table with a laptop and an iced coffee, beside a planted pond in the garden',
      'A green armchair at the window, a reading table and wooden shelves',
      'A vase of yellow chrysanthemums on a coffee table at the window',
    ])

    const steps = block('First time at the shop?').findAll('ol > li')
    expect(steps.map((step) => [step.get('span').text(), step.get('h3').text()])).toEqual([
      ['1', 'Choose what you like'],
      ['2', 'Pay at the counter'],
      ['3', 'Find a seat'],
    ])
    // A screen reader hears the numbers too, as the lists have none of their own.
    expect(steps.map((step) => step.find('[aria-hidden]').exists())).toEqual([false, false, false])
    expect([block('First time at the shop?').get('ol'), block('Choose a corner').get('ul')].map((list) => list.attributes('role'))).toEqual(['list', 'list'])
    expect(steps[1]!.get('p').text()).toBe('Cash or bank transfer, both are fine.')
  })

  it('VIS_ANY_PAG_HP_005: says where the shop is, and leads to its map', async () => {
    const { block, textOf } = await openFirstVisit()
    for (const text of ['12 Sample Street, Sample Ward', '7:00 AM to 9:00 PM, every day', 'Vietnam time (GMT+7)', '0900 000 000'])
      expect(textOf('Visit us')).toContain(text)
    const links = block('Visit us').findAll('a')
    expect(links.map((link) => link.text())).toEqual(['0900 000 000', 'Open the map'])
    expect(links[0]!.attributes('href')).toBe('tel:0900000000')
    expect(links[1]!.attributes()).toMatchObject({ href: shop.map, target: '_blank' })
  })

  it.each([
    ['Corners', 'Choose a corner'],
    ['Visit us', 'Visit us'],
  ])('VIS_ANY_PAG_BR_001: "%s" leads to "%s", the keyboard too', async (label, title) => {
    const { app, block } = await openFirstVisit()
    await app.findAll('main button').find((button) => button.text() === label)!.trigger('click')
    const heading = block(title).get('h2').element
    expect(document.activeElement).toBe(heading)
    expect(scrollIntoView.mock.contexts).toEqual([heading])
  })

  it('VISIT:BR4: tells a screen reader what the pond is and how to feed it', async () => {
    const { app } = await openFirstVisit()
    const pond = app.get('main canvas')
    expect(pond.attributes()).toMatchObject({ role: 'button', tabindex: '0', 'aria-label': 'A pond with a shoal of fish: drop food' })
    expect(plain(document.getElementById(pond.attributes('aria-describedby')!)!.textContent!)).toContain(
      'Touch the pond anywhere to drop food. Press Enter or the space bar to drop food in the middle.',
    )
  })

  it('VIS_ANY_PAG_EC_007: a corner without its picture keeps its texts', async () => {
    const { block } = await openFirstVisit()
    const corners = () => block('Choose a corner').findAll('li')
    await corners()[1]!.get('img').trigger('error')
    expect(corners().map((corner) => corner.find('img').exists())).toEqual([true, false, true])
    expect(corners()[1]!.text()).toMatch(/^The reading room, air-conditioned.*There are books on the shelves\./s)
  })
})

describe('whether the shop is open', () => {
  it.each([
    ['6:59', 'Closed now, opens at 7:00 AM'],
    ['7:00', 'Open now'],
    ['20:59', 'Open now'],
    ['21:00', 'Closed now, opens at 7:00 AM'],
    ['0:00', 'Closed now, opens at 7:00 AM'],
  ])('VIS_ANY_PAG_EC_001: at %s the page says "%s"', async (time, text) => {
    setClock(atTheShop(time))
    const { textOf } = await openFirstVisit()
    expect(textOf('Visit us')).toContain(text)
    expect(textOf('Visit us')).not.toContain(text === 'Open now' ? 'Closed now' : 'Open now')
  })

  it('VIS_ANY_PAG_EC_002: changes while the page is open', async () => {
    setClock(atTheShop('20:58'))
    const { textOf } = await openFirstVisit()
    expect(textOf('Visit us')).toContain('Open now')
    await vi.advanceTimersByTimeAsync(3 * 60_000)
    expect(textOf('Visit us')).toContain('Closed now, opens at 7:00 AM')
  })

  it('VIS_ANY_PAG_BR_004: is said in Vietnamese, with the times written that way', async () => {
    setClock(atTheShop('22:00'))
    const { textOf } = await openFirstVisit({ language: 'vi' })
    for (const text of ['7:00 đến 21:00, mỗi ngày', 'Giờ Việt Nam (GMT+7)', 'Quán đang đóng cửa, mở lại lúc 7:00']) expect(textOf('Ghé quán')).toContain(text)
  })

  it.each([
    ['winter', '2026-01-15T15:30:00Z', 'Paris time (GMT+1)', 'Open now'],
    ['summer', '2026-07-15T15:30:00Z', 'Paris time (GMT+2)', 'Closed now'],
  ])('VISIT:BR10: follows the clocks of the shop in %s', async (_, now, zone, state) => {
    Object.assign(shop, { openingHours: { opens: '9:00', closes: '17:00', timeZone: 'Europe/Paris', timeZoneName: 'Paris time' } })
    setClock(new Date(now))
    const { textOf } = await openFirstVisit()
    expect(textOf('Visit us')).toContain(zone)
    expect(textOf('Visit us')).toContain(state)
  })
})

it('VISIT:BR10: the shop can be open until midnight', async () => {
  Object.assign(shop, { openingHours: { ...shop.openingHours, closes: '24:00' } })
  setClock(atTheShop('23:59'))
  const { textOf } = await openFirstVisit()
  expect(textOf('Visit us')).toContain('7:00 AM to 12:00 AM, every day')
  expect(textOf('Visit us')).toContain('Open now')
})

describe('the identity of the shop', () => {
  it.each([
    ['English', 'en', ['The terrace', 'Under the plane trees.', 'The bar', 'Come in', 'Say hello', 'Sit down', 'Enjoy', '1 Example Street, Paris', '9:00 AM to 5:00 PM', 'Paris time (GMT+1)', 'Open now']],
    ['Vietnamese', 'vi', ['Sân hiên', 'Dưới hàng cây.', 'Quầy', 'Mời vào', 'Chào nhau', 'Ngồi xuống', 'Tận hưởng', 'Số 1 phố Ví Dụ, Paris', '9:00 đến 17:00', 'Giờ Paris (GMT+1)', 'Quán đang mở cửa']],
  ])('SHP_ANY_SIT_HP_011: First visit says what the shop set, in %s', async (_, language, expected) => {
    const step = (en: string, vi: string) => ({ title: { en, vi }, text: { en: `${en}.`, vi: `${vi}.` } })
    Object.assign(shop, {
      pondPicture: '/my-pond.webp',
      corners: [
        { picture: '/terrace.webp', pictureText: { en: 'Trees', vi: 'Cây' }, name: { en: 'The terrace', vi: 'Sân hiên' }, text: { en: 'Under the plane trees.', vi: 'Dưới hàng cây.' } },
        { picture: '/bar.webp', pictureText: { en: 'A bar', vi: 'Quầy' }, name: { en: 'The bar', vi: 'Quầy' }, text: { en: 'With a view.', vi: 'Có góc nhìn.' } },
      ],
      steps: [step('Come in', 'Mời vào'), step('Say hello', 'Chào nhau'), step('Sit down', 'Ngồi xuống'), step('Enjoy', 'Tận hưởng')],
      address: { en: '1 Example Street, Paris', vi: 'Số 1 phố Ví Dụ, Paris' },
      openingHours: { opens: '9:00', closes: '17:00', timeZone: 'Europe/Paris', timeZoneName: { en: 'Paris time', vi: 'Giờ Paris' } },
      phone: '+33 1 00 00 00 00',
      map: 'https://maps.example/paris',
    })
    setClock(new Date('2026-01-15T15:00:00Z'))
    const { app } = await openFirstVisit({ language })
    const main = app.get('main')
    for (const text of expected) expect(plain(main.text())).toContain(text)
    expect(main.findAll('ol > li')).toHaveLength(4)
    expect(main.findAll('ul > li img').map((image) => image.attributes('src'))).toEqual(['/terrace.webp', '/bar.webp'])
    expect(main.get('canvas').element.parentElement!.style.backgroundImage).toContain('/my-pond.webp')
    expect(main.get('a[href^="tel:"]').attributes('href')).toBe('tel:+33100000000')
    expect(main.get('a[target="_blank"]').attributes('href')).toBe('https://maps.example/paris')
    expect(main.text()).not.toMatch(/Sample|reading room|chrysanthemum|counter|Vietnam time|0900|Mẫu|máy lạnh|cúc vàng|ở quầy|Giờ Việt Nam/)
  })
})
