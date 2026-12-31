import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import type { Article } from '../src/shared/shop/article.ts'
import { readArticle } from './readArticle.ts'

interface ArticleOptions {
  /** Where the files of the articles are, in folders below it too. */
  folder: string
  /** What the shop sets for its articles. */
  shop: { articleTopics: { id: string }[]; suggestedBook?: { article: string } }
}

/** The text of an article, apart from what a card shows. */
const TEXT = '?article-text'

const addressOf = (file: string) => basename(file, '.md')

/**
 * Makes data of the files of the articles: the page gets neither Markdown nor HTML.
 * An article that is not complete stops the build, and so does an address that two of them have (ART:BR15, HOME:BR13).
 */
export function articles({ folder, shop }: ArticleOptions): Plugin {
  const root = normalizePath(folder)
  const topics = shop.articleTopics.map(({ id }) => id)
  let isBuild = false

  function read(file: string) {
    const { article, problems } = readArticle(addressOf(file), readFileSync(file, 'utf8'), topics)
    if (article && 'file' in article.image && !existsSync(join(dirname(file), article.image.file)))
      return { problems: [`the picture "${article.image.file}" is not next to it`] }
    return { article, problems }
  }

  function findProblems(): string[] {
    const files = existsSync(folder) ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.md')) : []
    const addresses = files.map(addressOf)
    const twice = new Set(addresses.filter((address, index) => addresses.indexOf(address) !== index))
    const wanted = shop.suggestedBook?.article
    return [
      ...files.flatMap((name) => read(join(folder, name)).problems.map((problem) => messageFor(addressOf(name), problem))),
      ...[...twice].map((address) => messageFor(address, 'another article has the same address')),
      ...(wanted !== undefined && !addresses.includes(wanted) ? [`The suggested book names the article "${wanted}", which does not exist.`] : []),
    ]
  }

  return {
    name: 'articles',
    configResolved: ({ command }) => void (isBuild = command === 'build'),
    buildStart() {
      const problems = findProblems()
      if (problems.length === 0) return
      // All at once, so that nobody has to build again to find the next one. Whoever is still writing can go on.
      if (isBuild) this.error(problems.join('\n'))
      else this.warn(problems.join('\n'))
    },
    load(id) {
      const file = id.replace(/\?.*$/, '')
      if (!file.startsWith(`${root}/`) || !file.endsWith('.md')) return
      this.addWatchFile(file)
      const { article, problems } = read(file)
      if (!article) this.error(problems.map((problem) => messageFor(addressOf(file), problem)).join('\n'))
      const { text, image, ...card } = article
      if (id.endsWith(TEXT)) return { code: `export default ${JSON.stringify(text)}`, moduleType: 'js' }
      if (!('file' in image)) return { code: `export default ${JSON.stringify({ ...card, image } satisfies Article)}`, moduleType: 'js' }
      return {
        code: `import url from ${JSON.stringify(`./${image.file}`)}\nexport default { ...${JSON.stringify(card)}, image: { url, text: ${JSON.stringify(image.text)} } }`,
        moduleType: 'js',
      }
    },
  }
}

const messageFor = (address: string, problem: string) => `The article "${address}" cannot be used: ${problem}.`
