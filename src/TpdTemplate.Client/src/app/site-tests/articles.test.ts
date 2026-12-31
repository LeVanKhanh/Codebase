import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseLanguage, homeTitle, menuOf, open, writeArticles } from '@/app/testing'
import { createToken } from '@/features/auth/testing'
import { shop } from '@/shared/shop/shop'

// Articles in the whole client. What needs a layout is in e2e/articles.spec.ts, and what the build refuses in build/articles.test.ts.

const coffee = 'Có gì trong một ly cà phê sữa đá?'
const book = 'Khu vườn bí mật và niềm vui chăm chút'
const chapter = 'Đọc xong một chương, bạn nhớ điều gì?'
const table = 'Bàn nhỏ bên cửa sổ'

type Options = Parameters<typeof open>[1]

async function openArticles(url = '/articles', options?: Options) {
  const opened = await open(url, options)
  const { app, title } = opened
  const main = () => app.get('main')
  const cards = () => app.findAll('main article')
  const topicButtons = () => app.findAll('main [aria-label="Topic"] button')
  return {
    ...opened,
    main,
    cards,
    card: (name: string) => cards().find((card) => card.get('h2').text() === name)!,
    titles: () => cards().map((card) => card.get('h2').text()),
    topics: () => topicButtons().map((button) => button.text()),
    chosen: () => topicButtons().filter((button) => button.attributes('aria-pressed') === 'true').map((button) => button.text()),
    choose: (topic: string) => topicButtons().find((button) => button.text() === topic)!.trigger('click'),
    /** Uses a link of the page, and waits for the page that it leads to. */
    async use(link: string, pageTitle: string) {
      await app.findAll('main a').find((candidate) => candidate.text() === link)!.trigger('click')
      await vi.waitFor(() => expect(title()).toBe(pageTitle), { timeout: 5000 })
    },
  }
}

const browserPrefers = (language: string) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue([language])

beforeEach(() => {
  browserPrefers('en-US')
})

describe('Articles', () => {
  it.each([
    ['somebody not signed in', undefined, false],
    ['Alice', createToken({ name: 'Alice' }), false],
    ['Root', createToken({ name: 'Root' }), true],
  ])('ART_ANY_PAG_HP_001: shows %s every article, the newest first', async (_, token, isAdmin) => {
    const { app, title, titles, cards } = await openArticles('/articles', { token, api: { '/users/me': () => Response.json({ isAdmin }) } })
    expect(title()).toBe('Articles')
    expect(document.title).toBe('Articles · Coffee Shop')
    expect(titles()).toEqual([coffee, book, chapter, table])
    const expected = [
      ['Coffee', 'Cùng một mẻ cà phê', /ca-phe-sua-da.*\.webp/],
      ['Books', 'Mary tìm thấy', undefined],
      ['Knowledge', 'Một cách ghi chú', /cappuccino.*\.webp/],
      ['Essays', 'Sáng thứ Bảy', /croissant-bo.*\.webp/],
    ] as const
    cards().forEach((card, index) => {
      const [topic, opening, picture] = expected[index]!
      for (const part of [topic, '1 min read', opening]) expect(card.text()).toContain(part)
      expect(card.get('a').text()).toMatch(/^Read on\b/)
      if (picture) expect(card.get('img').attributes('src')).toMatch(picture)
      else expect(card.text()).toContain('The Secret Garden')
    })
    expect(menuOf(app).current()).toEqual(['Articles'])
  })

  it('ART_ANY_PAG_HP_003: shows only one topic, and all again', async () => {
    const { titles, topics, chosen, choose } = await openArticles()
    expect(topics()).toEqual(['All', 'Coffee', 'Books', 'Knowledge', 'Essays'])
    expect(chosen()).toEqual(['All'])
    await choose('Books')
    await vi.waitFor(() => expect(titles()).toEqual([book]))
    expect(chosen()).toEqual(['Books'])
    await choose('All')
    await vi.waitFor(() => expect(titles()).toEqual([coffee, book, chapter, table]))
    expect(chosen()).toEqual(['All'])
  })

  it('ART_ANY_PAG_BR_001: keeps the topic in its address', async () => {
    const alice = await openArticles()
    await alice.choose('Books')
    await vi.waitFor(() => expect(alice.titles()).toEqual([book]))
    const address = alice.router.currentRoute.value.fullPath

    await alice.use(`Read on ${book}`, book)
    alice.router.back()
    await vi.waitFor(() => expect(alice.title()).toBe('Articles'), { timeout: 5000 })
    expect([alice.titles(), alice.chosen()]).toEqual([[book], ['Books']])

    // The same as loading the page again, or as Bob opening the address.
    localStorage.clear()
    const bob = await openArticles(address)
    expect([bob.titles(), bob.chosen()]).toEqual([[book], ['Books']])
  })

  it('ART_ANY_PAG_BR_004: puts the newest first, and articles of one day by their titles', async () => {
    writeArticles({ a: { title: 'Trà', date: '2026-12-30' }, b: { title: 'Bánh', date: '2026-12-30' }, c: { title: 'Đá', date: '2026-12-31' } })
    const { titles } = await openArticles()
    expect(titles()).toEqual(['Đá', 'Bánh', 'Trà'])
  })

  it.each([
    [3, '1 min read'],
    [200, '1 min read'],
    [201, '2 min read'],
    [400, '2 min read'],
  ])('ART_ANY_PAG_EC_001: an article of %i words says "%s"', async (words, expected) => {
    // Signs of Markdown and the address of a link are no words.
    const text = ['**one**', ...Array.from({ length: words - 3 }, () => 'word')].join('\n\n')
    writeArticles({ tea: { title: 'Tea', opening: 'Hot.', text } })
    const { card } = await openArticles()
    expect(card('Tea').text()).toContain(expected)
  })

  it('ART_ANY_PAG_EC_002: takes a topic that the shop does not have for "All"', async () => {
    const { titles, chosen } = await openArticles('/articles?topic=travel')
    expect(titles()).toHaveLength(4)
    expect(chosen()).toEqual(['All'])
  })

  it('ART_ANY_PAG_EC_003: has no button for a topic without an article', async () => {
    writeArticles({ a: { topic: 'essays' }, b: { topic: 'coffee' }, c: { topic: 'books' } })
    const { topics, titles, chosen } = await openArticles('/articles?topic=knowledge')
    expect(topics()).toEqual(['All', 'Coffee', 'Books', 'Essays'])
    expect(titles()).toHaveLength(3)
    expect(chosen()).toEqual(['All'])
  })

  it('ART_ANY_PAG_BR_009: without any article nothing leads there, and the page says so', async () => {
    writeArticles({})
    shop.suggestedBook = undefined
    const home = await open('/')
    expect(menuOf(home.app).items().map((item) => item.text())).toEqual(['Home', 'Menu', 'My bag'])
    expect(home.app.findAll('a').filter((link) => link.attributes('href')?.startsWith('/articles'))).toEqual([])
    const { title, main, topics } = await openArticles()
    expect(title()).toBe('Articles')
    expect(main().text()).toContain('There is no article yet.')
    expect(topics()).toEqual([])
    expect((await openArticles('/articles/gone')).title()).toBe('Page not found')
  })
})

describe('an article', () => {
  it('ART_ANY_PAG_HP_002: is read from its card, and leads back to all', async () => {
    const { app, title, main, choose, chosen, titles, use } = await openArticles()
    await choose('Essays')
    await vi.waitFor(() => expect(titles()).toEqual([table]))
    await use(`Read on ${table}`, table)
    const text = main().text()
    for (const part of ['Essays', 'Dec 28, 2026', '1 min read', 'Sáng thứ Bảy, có người đến quán', 'Chiếc bánh sừng bò còn ấm.', 'nhiều chuyện để kể hơn.']) expect(text).toContain(part)
    expect(main().get('time').attributes('datetime')).toBe('2026-12-28')
    expect(main().get('img').attributes()).toMatchObject({ src: expect.stringMatching(/croissant-bo.*\.webp/), alt: 'Bánh sừng bò' })
    expect(document.title).toBe(`${table} · Coffee Shop`)
    expect(app.findAll('h1')).toHaveLength(1)
    expect(menuOf(app).current()).toEqual(['Articles'])

    await use('All articles', 'Articles')
    expect(title()).toBe('Articles')
    expect(chosen()).toEqual(['All'])
    expect(titles()).toHaveLength(4)
  })

  it('ART_ANY_PAG_HP_004: opens from a link that somebody sent, without signing in', async () => {
    const { app, title, router } = await openArticles('/articles/ca-phe-sua-da')
    expect(title()).toBe(coffee)
    expect(router.currentRoute.value.fullPath).toBe('/articles/ca-phe-sua-da')
    expect(menuOf(app).signIn()).toBeDefined()
  })

  it.each([
    ['English', 'en-US', ['Essays', '1 min read', 'Dec 28, 2026']],
    ['Vietnamese', 'vi-VN', ['Tản văn', '1 phút đọc', '28 thg 12, 2026']],
  ])('ART_ANY_PAG_BR_003: with the site in %s it is still in its own language, and says so', async (_, language, ofTheSite) => {
    browserPrefers(language)
    const { main } = await openArticles('/articles/ban-nho-ben-cua-so')
    const languageOf = (element: Element) => element.closest('[lang]')!.getAttribute('lang')
    const elementWith = (text: string) => main().findAll('*').filter((element) => element.text().includes(text)).at(-1)!.element
    for (const text of ofTheSite) expect(languageOf(elementWith(text))).toBe(language.slice(0, 2))
    for (const text of [table, 'Sáng thứ Bảy', 'Chiếc bánh sừng bò']) expect(languageOf(elementWith(text))).toBe('vi')
    expect(languageOf(main().get('img').element)).toBe('vi')
  })

  it('ART:BR10: keeps its language when the site changes to another', async () => {
    const { title, main } = await openArticles('/articles/ban-nho-ben-cua-so')
    await chooseLanguage('Tiếng Việt')
    expect(title()).toBe(table)
    expect(main().text()).toContain('28 thg 12, 2026')
  })

  it('ART_ANY_PAG_BR_005: can have headings, lists, quotes, links, bold and italics', async () => {
    const text = '## Before\n\nVery **hot** and *slow*.\n\n- milk\n- ice\n\n3. pour\n4. wait\n\n> Drink.\n\nSee [the menu](/products), or [write](mailto:shop@example.com).\n\n### After'
    writeArticles({ tea: { text } })
    const { app, main } = await openArticles('/articles/tea')
    const textsOf = (selector: string) => main().findAll(selector).map((element) => element.text())
    expect(textsOf('h2')).toEqual(['Before'])
    expect(textsOf('h3')).toEqual(['After'])
    expect(textsOf('strong')).toEqual(['hot'])
    expect(textsOf('em')).toEqual(['slow'])
    expect(textsOf('ul > li')).toEqual(['milk', 'ice'])
    expect(textsOf('ol > li')).toEqual(['pour', 'wait'])
    expect(main().get('ol').attributes('start')).toBe('3')
    expect(textsOf('blockquote')).toEqual(['Drink.'])
    expect(main().text()).not.toMatch(/[*#>[\]]|^- /m)
    expect(main().findAll('a').map((link) => link.attributes('href'))).toEqual(['/articles', '/products', 'mailto:shop@example.com'])
    // The title is the only heading of the first level, whatever the text has.
    expect(app.findAll('h1')).toHaveLength(1)
  })

  it('ART_ANY_PAG_BR_006: shows HTML as it was typed, and does not carry it out', async () => {
    const typed = '<img src=x onerror=alert(1)>'
    writeArticles({ tea: { text: `Look: ${typed} here.\n\n<script>alert(2)</script>\n\n[Press](javascript:alert(3))\n\n![A cup](https://example.com/cup.png)` } })
    const alert = vi.fn()
    vi.stubGlobal('alert', alert)
    const { main } = await openArticles('/articles/tea')
    expect(main().text()).toContain(`Look: ${typed} here.`)
    expect(main().text()).toContain('<script>alert(2)</script>')
    expect(main().text()).toContain('[Press](javascript:alert(3))')
    expect(main().text()).toContain('![A cup](https://example.com/cup.png)')
    expect(main().findAll('img').map((image) => image.attributes('alt'))).toEqual(['A cup of tea'])
    expect(main().find('script').exists()).toBe(false)
    expect(main().findAll('a')).toHaveLength(1)
    expect(alert).not.toHaveBeenCalled()
  })

  it.each([
    ['https://example.com/rain?a=1#b', '_blank'],
    ['http://example.com', '_blank'],
    ['tel:+84901234567', undefined],
    ['/articles/tea#top', undefined],
  ])('ART:BR11: a link to %s is one', async (href, target) => {
    writeArticles({ tea: { text: `[Press](${href})` } })
    const { main } = await openArticles('/articles/tea')
    const link = main().findAll('a').find((candidate) => candidate.text() === 'Press')!
    expect([link.attributes('href'), link.attributes('target')]).toEqual([href, target])
  })

  it('ART:BR11: a link that was copied from HTML has its real address', async () => {
    writeArticles({ tea: { text: '[Press](https://example.com/rain?a=1&amp;b=2)' } })
    const { main } = await openArticles('/articles/tea')
    expect(main().findAll('a').at(-1)!.attributes('href')).toBe('https://example.com/rain?a=1&b=2')
  })

  // A browser takes each of these for "http://example.com/", though they look like a page of this site.
  it.each(['//example.com', '/\\example.com', '/\t/example.com', '/\t\\example.com'])('ART:BR11: %j is shown as it was typed', async (href) => {
    expect(new URL(href, 'http://shop.test').host).toBe('example.com')
    writeArticles({ tea: { text: `[Press](<${href}>)` } })
    const { main } = await openArticles('/articles/tea')
    expect(main().text()).toContain('[Press](<')
    expect(main().findAll('a').map((link) => link.text())).toEqual(['All articles'])
  })

  it.each(['/articles/gone', '/articles/Tea', '/gone'])('NAV:BR18: Back from a link to %s returns to the article with the link', async (href) => {
    writeArticles({ tea: { title: 'Tea', text: `[Press](${href})` } })
    const { title, router, use } = await openArticles()
    await use('Read on Tea', 'Tea')
    await use('Press', 'Page not found')
    expect(router.currentRoute.value.fullPath).toBe(href)
    router.back()
    await vi.waitFor(() => expect(title()).toBe('Tea'), { timeout: 5000 })
    router.back()
    await vi.waitFor(() => expect(title()).toBe('Articles'), { timeout: 5000 })
  })

  it.each(['/articles', '/articles/khu-vuon-bi-mat'])('ART_ANY_PAG_BR_008: on %s the book has a drawn cover', async (url) => {
    const { main, cards, card } = await openArticles(url)
    const place = cards().length > 1 ? card(book) : main()
    expect(place.text()).toMatch(/The Secret Garden\s*F\. H\. Burnett/)
    expect(place.find('img').exists()).toBe(false)
  })

  it.each([
    '/articles/khong-co',
    '/articles/Ban-Nho-Ben-Cua-So',
    '/articles/ban-nho-ben-cua-so/more',
    '/articles/b%C3%A0n-nh%E1%BB%8F?from=mail#text',
  ])('ART_ANY_PAG_EC_002: %s shows "Page not found", and stays the address', async (url) => {
    const { app, title, router } = await openArticles(url)
    expect(title()).toBe('Page not found')
    expect(document.title).toBe('Page not found · Coffee Shop')
    expect(router.currentRoute.value.fullPath).toBe(url)
    expect(menuOf(app).current()).toEqual([])
  })

  it.each(['/articles', '/articles/ban-nho-ben-cua-so'])('ART_ANY_PAG_EC_005: on %s a picture that cannot be loaded gives way to the drawing', async (url) => {
    const { main, cards, card } = await openArticles(url)
    const place = () => (cards().length > 1 ? card(table) : main())
    await place().get('img').trigger('error')
    expect(place().find('img').exists()).toBe(false)
    expect(place().find('.text-primary [class*="lucide"], .text-primary svg').exists()).toBe(true)
  })
})

describe('what the shop sets', () => {
  it.each([
    ['en', ['All', 'Tea', 'Travel'], 'A guide to tea', 'A guest'],
    ['vi', ['Tất cả', 'Trà', 'Du lịch'], 'Sách về trà', 'Một vị khách'],
  ])('SHP_ANY_SIT_HP_012: in "%s" the site has the topics, the articles and the book of the shop', async (language, topicNames, bookTitle, bookAuthor) => {
    Object.assign(shop, {
      articleTopics: [
        { id: 'tea', name: { en: 'Tea', vi: 'Trà' } },
        { id: 'travel', name: { en: 'Travel', vi: 'Du lịch' } },
      ],
      suggestedBook: { article: 'tea-guide', title: { en: 'A guide to tea', vi: 'Sách về trà' }, author: { en: 'A guest', vi: 'Một vị khách' } },
      productOfToday: undefined,
      sloganIntro: 'Hello',
    })
    writeArticles({ 'tea-guide': { title: 'Reading about tea', topic: 'tea' }, hue: { title: 'Two days in Huế', topic: 'travel' } })
    browserPrefers(language)
    const ofTheSample = /Coffee(?! Shop)|Books|Knowledge|Essays|Cà phê|Sách(?! về| gợi)|Tri thức|Tản văn|Secret|Burnett|Khu vườn|Bàn nhỏ/

    const home = await open('/')
    expect(home.title()).not.toBe('')
    const text = home.app.get('main').text()
    for (const part of [...topicNames, 'Reading about tea', 'Two days in Huế', bookTitle, bookAuthor]) expect(text).toContain(part)
    expect(text).not.toMatch(ofTheSample)

    const { titles, main } = await openArticles()
    expect(main().findAll('button').map((button) => button.text())).toEqual(topicNames)
    expect(titles()).toEqual(['Reading about tea', 'Two days in Huế'])
    expect(main().text()).not.toMatch(ofTheSample)
  })
})

it('ART:BR1: Home and the menu lead to Articles', async () => {
  const { app, title } = await open('/')
  expect(title()).toBe(homeTitle)
  await menuOf(app).item('Articles').trigger('click')
  await vi.waitFor(() => expect(title()).toBe('Articles'), { timeout: 5000 })
})
