// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { build } from 'vite'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { articles } from './articles.ts'

// What stops the build of the site. Each test really builds, a page with nothing but the articles of a folder.

const complete = {
  title: 'Trà đào',
  topic: 'coffee',
  date: '2026-12-30',
  language: 'vi',
  opening: 'Một ly trà.',
  picture: 'tea.webp',
  pictureText: 'Ly trà',
}
type Top = Partial<Record<keyof typeof complete | 'bookTitle' | 'bookAuthor' | 'titel', string>>

let site: string
beforeEach(() => {
  site = mkdtempSync(join(tmpdir(), 'articles-'))
  write('articles/tea.webp', 'a picture')
  write('page.js', "export default [import.meta.glob('./articles/**/*.md', { eager: true }), import.meta.glob('./articles/**/*.md', { eager: true, query: '?article-text' })]")
})
afterEach(() => rmSync(site, { recursive: true }))

function write(name: string, content: string): void {
  const file = join(site, name)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}
const writeArticle = (name: string, change: Top = {}, text = 'Uống khi còn lạnh.') =>
  write(`articles/${name}.md`, ['---', ...Object.entries({ ...complete, ...change }).flatMap(([field, value]) => (value === undefined ? [] : `${field}: ${value}`)), '---', '', text].join('\n'))

/** Builds the page and gives its code. */
async function buildSite(suggestedBook?: { article: string }): Promise<string> {
  const shop = { articleTopics: [{ id: 'coffee' }, { id: 'books' }], suggestedBook }
  const result = await build({
    root: site,
    configFile: false,
    logLevel: 'silent',
    plugins: [articles({ folder: join(site, 'articles'), shop })],
    build: { write: false, minify: false, assetsInlineLimit: 0, lib: { entry: join(site, 'page.js'), formats: ['es'] } },
  })
  return [result].flat().flatMap((part) => ('output' in part ? part.output : [])).map((file) => (file.type === 'chunk' ? file.code : '')).join('\n')
}
const messageOfBuild = (suggestedBook?: { article: string }) => buildSite(suggestedBook).then(() => 'built', (error: Error) => error.message)

it('builds with an article that is complete, with a picture or with the cover of a book', async () => {
  writeArticle('tra-dao')
  writeArticle('2026/khu-vuon', { picture: undefined, pictureText: undefined, bookTitle: 'The Secret Garden', bookAuthor: 'F. H. Burnett', topic: 'books' })
  const code = await buildSite({ article: 'khu-vuon' })
  for (const part of ['Trà đào', 'Uống khi còn lạnh.', 'The Secret Garden']) expect(code).toContain(part)
})

it.each<[string, Top, string | undefined, string]>([
  ['without a title', { title: undefined }, undefined, 'title'],
  ['with an empty title', { title: '' }, undefined, 'title'],
  ['without a text', {}, '', 'text'],
  ['without a picture and without a cover', { picture: undefined, pictureText: undefined }, undefined, 'picture'],
  ['with a picture and with a cover', { bookTitle: 'Tea', bookAuthor: 'A guest' }, undefined, 'a picture and the cover of a book'],
  ['with a line at its top that is not known', { titel: 'Tea' }, undefined, '"titel: Tea"'],
  ['with the topic "Travel", which the shop does not have', { topic: 'travel' }, undefined, 'topic'],
  ['with the date 2026-02-30', { date: '2026-02-30' }, undefined, 'date'],
  ['with a date in another order', { date: '30/12/2026' }, undefined, 'date'],
  ['without a topic', { topic: undefined }, undefined, 'topic'],
  ['without a date', { date: undefined }, undefined, 'date'],
  ['without a language', { language: undefined }, undefined, 'language'],
  ['without an opening', { opening: undefined }, undefined, 'opening'],
  ['with a picture that nobody described', { pictureText: undefined }, undefined, 'description of the picture'],
  ['with a picture that is not there', { picture: 'juice.webp' }, undefined, 'juice.webp'],
  ['with a cover that names no author', { picture: undefined, pictureText: undefined, bookTitle: 'Tea' }, undefined, 'author'],
])('ART_ANY_PAG_BR_010: an article %s stops the build', async (_, change, text, named) => {
  writeArticle('ca-phe')
  writeArticle('tra-dao', change, text)
  const message = await messageOfBuild()
  expect(message).toContain('"tra-dao"')
  expect(message).toContain(named)
  expect(message).not.toContain('"ca-phe"')
})

it('ART_ANY_PAG_BR_010: every mistake is in one message', async () => {
  writeArticle('tra-dao', { title: undefined, date: '2026-02-30' })
  writeArticle('ca-phe', { topic: 'travel' })
  expect(await messageOfBuild()).toMatch(/"ca-phe".*topic[^]*"tra-dao".*title[^]*"tra-dao".*date/)
})

it('ART:BR15: a line that cannot be read, or an address that cannot be one, stops the build', async () => {
  writeArticle('Trà Đào')
  write('articles/ca-phe.md', 'Only a text.')
  const message = await messageOfBuild()
  expect(message).toContain('"Trà Đào"')
  expect(message).toContain('"ca-phe"')
})

it('ART_ANY_PAG_BR_011: two articles with one address stop the build', async () => {
  writeArticle('ca-phe-sua-da')
  writeArticle('2026/ca-phe-sua-da', { picture: '../tea.webp' })
  expect(await messageOfBuild()).toMatch(/"ca-phe-sua-da".*same address/)
})

it('HOM_ANY_PAG_BR_009: a suggested book without its article stops the build', async () => {
  writeArticle('khu-vuon-bi-mat')
  expect(await messageOfBuild({ article: 'khu-vuon' })).toContain('"khu-vuon"')
  expect(await messageOfBuild({ article: 'khu-vuon-bi-mat' })).toBe('built')
})
