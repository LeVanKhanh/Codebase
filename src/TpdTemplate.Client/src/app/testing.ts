import { useToast } from '@nuxt/ui/composables'
import ui from '@nuxt/ui/vue-plugin'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { DOMWrapper, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { createToken } from '@/features/auth/testing'
import type { MySettings } from '@/features/settings/api'
import { forgetUser } from '@/features/settings/mySettings'
import { configureHttp } from '@/shared/api/http'
import type { Article } from '@/shared/shop/article'
import { articles } from '@/shared/shop/articles'
import { articleTexts } from '@/shared/shop/articleTexts'
import { shop } from '@/shared/shop/shop'
import { readArticle } from '../../build/readArticle'
import App from './App.vue'
import { handleExpiredSignIn } from './expiredSignIn'
import { createQueryClient } from './queryClient'
import { createAppRouter } from './router'
import { startVisit } from './startVisit'
import { forgetOnUserChange } from './userChange'

/** The heading of Home: the slogan of the shop, in English. */
export const homeTitle = shop.slogan.map((line) => (typeof line === 'string' ? line : line.en)).join(' ')

/** Gets the address that was asked for, and what was sent with it. */
export type Answer = (request: string, init?: RequestInit) => Response | Promise<Response>

const sampleShop = { ...shop }
const sampleArticles = [...articles]
const sampleTexts = { ...articleTexts }
/** The settings of the signed-in user. */
export const READ_MINE = 'GET /api/v1/users/me/settings'
export const CHANGE_MINE = 'PATCH /api/v1/users/me/settings'
const nothingSet: MySettings = { language: null, appearance: null, timeZone: null }
const noItems = { currentPage: 1, totalItems: 0, totalPages: 0, items: [] }
let opened: VueWrapper | undefined
let watching: EffectScope | undefined

function close(): void {
  // Confirmations outlive the client that showed them: they are in a variable of the module.
  useToast().clear()
  opened?.unmount()
  opened = undefined
  // Otherwise the page that is gone still hears who signs in on the next one.
  watching?.stop()
}

// Importing this file is enough: each test starts with a new browser and the sample shop.
beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})
afterEach(() => {
  close()
  Object.assign(shop, sampleShop)
  articles.splice(0, Infinity, ...sampleArticles)
  Object.assign(articleTexts, sampleTexts)
  vi.unstubAllEnvs()
  document.head.replaceChildren()
})

/** What the owner writes at the top of the file of an article, and its text. Without a picture it gets one. */
export type WrittenArticle = Partial<Record<'title' | 'topic' | 'date' | 'language' | 'opening' | 'picture' | 'pictureText' | 'bookTitle' | 'bookAuthor' | 'text', string>>

/** The file of an article that is complete, unless a value is undefined. */
export function articleFile({ text = 'A text.', ...top }: WrittenArticle): string {
  const image = 'bookTitle' in top ? {} : { picture: 'tea.webp', pictureText: 'A cup of tea' }
  const lines = { title: 'A title', topic: 'coffee', date: '2026-12-30', language: 'en', opening: 'An opening.', ...image, ...top }
  return ['---', ...Object.entries(lines).flatMap(([name, value]) => (value === undefined ? [] : `${name}: ${value}`)), '---', '', text].join('\n')
}

/** The owner deletes the sample articles and writes these, each by its address. Before the site is opened. */
export function writeArticles(written: Record<string, WrittenArticle>): void {
  const topics = shop.articleTopics.map(({ id }) => id)
  const read = Object.entries(written).map(([address, file]): Article => {
    const { article, problems } = readArticle(address, articleFile(file), topics)
    if (!article) throw new Error(problems.join())
    const { text, image, ...card } = article
    articleTexts[address] = text
    return { ...card, image: 'file' in image ? { url: `/pictures/${image.file}`, text: image.text } : image }
  })
  articles.splice(0, Infinity, ...read)
}

/**
 * The whole client as in production, over an API without data and a stand-in for Google. `api` replaces answers, by a part of the address;
 * "POST /api/v1/orders" is for that method only. The first one that fits counts.
 * `device` is what the device asks for: light, unless it is given.
 * Opening it a second time in one test loads the page again: the browser keeps what it remembers.
 */
export async function open(url: string, { token, api = {}, categories = [], device = 'light' }: { token?: string; api?: Record<string, Answer>; categories?: object[]; device?: 'light' | 'dark' } = {}) {
  close()
  vi.stubEnv('DEV', false)
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-1')
  // jsdom has no layout and draws nothing: the router cannot scroll, and the pond stays without fish.
  vi.stubGlobal('scrollTo', vi.fn())
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const matches = (query: string) => query === `(prefers-color-scheme: ${device})`
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matches(query), addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  const answers: Record<string, Answer> = {
    // First, because "/users/me" fits them too.
    [READ_MINE]: api[READ_MINE] ?? (() => Response.json(nothingSet)),
    [CHANGE_MINE]: api[CHANGE_MINE] ?? (() => new Response(null, { status: 204 })),
    ...api,
    '/categories': () => Response.json(categories),
    '/users/me': api['/users/me'] ?? (() => Response.json({ isAdmin: false })),
  }
  const fetch = vi.fn((request: string, init?: RequestInit) => {
    const answer = Object.entries(answers).find(([path]) => `${init?.method ?? 'GET'} ${request}`.includes(path))?.[1]
    return Promise.resolve().then(() => (answer ? answer(request, init) : Response.json(noItems)))
  })
  vi.stubGlobal('fetch', fetch)
  const google = { initialize: vi.fn(), renderButton: vi.fn() }
  vi.stubGlobal('google', { accounts: { id: google } })

  // A page that is loaded knows nothing of the user before it. In a test the variables of the modules are still there.
  forgetUser(false)
  const pinia = createPinia()
  setActivePinia(pinia)
  const session = useSessionStore()
  if (token) session.signIn(token)
  // As in a browser: the address is there first, and the router starts from it.
  const history = createMemoryHistory()
  history.replace(url)
  const router = createAppRouter(history)
  configureHttp({ getAccessToken: session.getAccessToken, onUnauthorized: handleExpiredSignIn(router) })
  const queryClient = createQueryClient()
  watching = effectScope(true)
  watching.run(() => forgetOnUserChange(queryClient))
  await startVisit(session.getAccessToken() !== undefined)
  const app = mount(App, {
    attachTo: document.body,
    global: { plugins: [pinia, [VueQueryPlugin, { queryClient }], router, ui] },
  })
  opened = app
  // Spaces and line breaks count once, as on the screen.
  const title = () => app.find('h1').text().replace(/\s+/g, ' ')
  await vi.waitFor(() => expect(app.find('h1').exists()).toBe(true), { timeout: 5000 })

  /** The visitor uses the button that Google draws, and Google answers with a token. */
  async function signInWithGoogle(name = 'Alice') {
    await vi.waitFor(() => expect(document.head.querySelector('script')).not.toBeNull())
    document.head.querySelector('script')!.dispatchEvent(new Event('load'))
    await vi.waitFor(() => expect(google.renderButton).toHaveBeenCalled())
    google.initialize.mock.lastCall![0].callback({ credential: createToken({ name }) })
    // The title alone says little: the sign-in page may still change to the language of the user.
    await vi.waitFor(() => expect(router.currentRoute.value.name).not.toBe('sign-in'), { timeout: 5000 })
    await vi.waitFor(() => expect(['Sign in', 'Đăng nhập']).not.toContain(title()), { timeout: 5000 })
  }
  return { app, router, fetch, title, signInWithGoogle }
}

type OpenedApp = Awaited<ReturnType<typeof open>>['app']

/** The sidebar. The menu of a small screen has the same content: see e2e/menu.spec.ts. */
export function menuOf(app: OpenedApp) {
  const sidebar = () => app.get('aside')
  const items = () => sidebar().findAll('nav[aria-label="Main"] a')
  const item = (name: string) => items().find((link) => link.text().startsWith(name))!
  return {
    sidebar,
    items,
    item,
    /** The names of the items that stand out. */
    current: () => sidebar().findAll('[aria-current="page"]').map((link) => link.text()),
    toggle: () => app.get('header button[aria-label="Show names in the sidebar"]'),
    signIn: () => sidebar().findAll('a').find((link) => link.text() === 'Sign in'),
    /** The button with the initials and the name. */
    user: (name: string) => sidebar().findAll('button').find((button) => button.text().includes(name)),
  }
}

const inBody = () => new DOMWrapper(document.body)

/** The buttons to change the language, in whatever language they are named. */
export const languageSwitches = (part: Pick<DOMWrapper<Element>, 'findAll'> = inBody()) =>
  part.findAll('button').filter((button) => /^(Change language|Đổi ngôn ngữ)$/.test(button.attributes('aria-label') ?? ''))

/** Opens the list of languages. */
export async function openLanguages() {
  const entries = () => inBody().findAll('[role="menuitemcheckbox"]')
  await languageSwitches()[0]!.trigger('click')
  await vi.waitFor(() => expect(entries()).not.toHaveLength(0))
  return { names: entries().map((entry) => entry.text()), choose: (name: string) => entries().find((entry) => entry.text() === name)!.trigger('click') }
}

export async function chooseLanguage(name: string): Promise<void> {
  await (await openLanguages()).choose(name)
  await vi.waitFor(() => expect(inBody().find('[role="menuitemcheckbox"]').exists()).toBe(false))
}

/** Every text that a person can see, or hear from a screen reader, and the title of the tab. */
export function allTexts(): string[] {
  const texts = [document.title]
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) if (!walker.currentNode.parentElement!.closest('script, style')) texts.push(walker.currentNode.textContent!)
  for (const name of ['aria-label', 'aria-description', 'placeholder', 'title', 'alt'])
    for (const element of document.body.querySelectorAll(`[${name}]`)) texts.push(element.getAttribute(name)!)
  return [...new Set(texts.map((text) => text.replace(/\s+/g, ' ').trim()).filter(Boolean))]
}

/** Chooses "Sign out", or what it is called in another language, in the menu on the name, which is rendered in the body. */
export async function signOut(app: OpenedApp, name: string, label = 'Sign out'): Promise<void> {
  await menuOf(app).user(name)!.trigger('click')
  const signOutItem = () => new DOMWrapper(document.body).findAll('[role="menuitem"]').find((entry) => entry.text() === label)
  await vi.waitFor(() => expect(signOutItem()).toBeDefined())
  await signOutItem()!.trigger('click')
}

/** An API that keeps the settings of everybody by their name, and what was sent to change them. */
export function accountsApi(accounts: Record<string, Partial<MySettings>> = {}) {
  const sent: { name: string; change: Partial<MySettings> }[] = []
  // The name is in the token of createToken.
  const nameIn = (init?: RequestInit) => {
    const claims = new Headers(init?.headers).get('Authorization')!.split('.')[1]!
    return (JSON.parse(atob(claims.replaceAll('-', '+').replaceAll('_', '/'))) as { name: string }).name
  }
  const api: Record<string, Answer> = {
    [READ_MINE]: (_, init) => Response.json({ ...nothingSet, ...accounts[nameIn(init)] }),
    [CHANGE_MINE]: (_, init) => {
      const name = nameIn(init)
      const change = JSON.parse(String(init!.body)) as Partial<MySettings>
      sent.push({ name, change })
      accounts[name] = { ...accounts[name], ...change }
      return new Response(null, { status: 204 })
    },
  }
  return { accounts, sent, api }
}

/** What a person sees of the language and of light or dark. */
export const site = () => ({
  language: document.documentElement.lang,
  brightness: ['light', 'dark'].filter((name) => document.documentElement.classList.contains(name)).join(),
})

export async function chooseBrightness(app: OpenedApp, name: 'light' | 'dark'): Promise<void> {
  await app.get(`button:is([aria-label="Switch to ${name} mode"], [aria-label="Chuyển sang chế độ ${name === 'dark' ? 'tối' : 'sáng'}"])`).trigger('click')
  await vi.waitFor(() => expect(site().brightness).toBe(name))
}

/** An answer that waits until the test lets it arrive. */
export function heldBack(): { answer: Answer; arrive: (response: Response | Error) => void } {
  let settle: (response: Response | Error) => void = () => {}
  const response = new Promise<Response>((resolve, reject) => (settle = (result) => (result instanceof Error ? reject(result) : resolve(result))))
  return { answer: () => response, arrive: (result) => settle(result) }
}
