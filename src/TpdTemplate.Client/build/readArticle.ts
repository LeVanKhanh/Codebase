import { Lexer, type Token, type Tokens } from 'marked'
import type { Article, ArticleElement, ArticleNode } from '../src/shared/shop/article.ts'

/** An article as it is in its file: the picture still has the name of its file. */
export type ArticleFile = Omit<Article, 'image'> & {
  image: { file: string; text: string } | { bookTitle: string; bookAuthor: string }
  text: ArticleNode[]
}

/** What to write in the file, and how a message calls it. */
const fields = {
  title: 'title',
  topic: 'topic',
  date: 'date',
  language: 'language',
  opening: 'opening',
  picture: 'picture',
  pictureText: 'description of the picture',
  bookTitle: 'title of the book on the cover',
  bookAuthor: 'author of the book on the cover',
}
type Field = keyof typeof fields

const WORDS_PER_MINUTE = 200

/** Reads the file of an article. What is wrong with it is in `problems`, and then there is no article. */
export function readArticle(address: string, source: string, topics: string[]): { article?: ArticleFile; problems: string[] } {
  const problems: string[] = []
  const [, top, markdown] = /^\uFEFF?---[ \t]*\r?\n(.*?)^---[ \t]*(?:\r?\n(.*))?$/ms.exec(source) ?? []
  if (top === undefined) return { problems: ['the lines at its top are missing: they stand between two lines with "---"'] }

  const values: Partial<Record<Field, string>> = {}
  for (const line of top.split(/\r?\n/).filter((line) => line.trim())) {
    const [, name, value] = /^(\w+):(.*)$/.exec(line) ?? []
    if (name === undefined || !Object.hasOwn(fields, name)) problems.push(`this line at its top is not known: "${line}"`)
    else if (values[name as Field] !== undefined) problems.push(`the ${fields[name as Field]} is there twice`)
    else values[name as Field] = value!.trim()
  }
  const required = (...names: Field[]) => {
    for (const name of names) if (!values[name]) problems.push(`the ${fields[name]} is missing ("${name}")`)
  }

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(address))
    problems.push('the name of its file is its address, and can have only lower-case letters without accents, digits and hyphens')
  required('title', 'topic', 'date', 'language', 'opening')
  const { title = '', topic = '', date = '', language = '', opening = '' } = values
  if (topic && !topics.includes(topic)) problems.push(`the topic "${topic}" is none of the shop: ${topics.join(', ')}`)
  if (date && !isDate(date)) problems.push(`the date "${date}" does not exist, or is not written like 2026-12-31`)
  if (language && !/^[a-z]{2,3}$/.test(language)) problems.push(`the language "${language}" is not a short code such as "vi"`)

  const hasPicture = values.picture !== undefined || values.pictureText !== undefined
  const hasCover = values.bookTitle !== undefined || values.bookAuthor !== undefined
  if (hasPicture && hasCover) problems.push('it has a picture and the cover of a book: only one of them has a place')
  else if (hasCover) required('bookTitle', 'bookAuthor')
  else if (hasPicture) required('picture', 'pictureText')
  else problems.push('the picture is missing: give it "picture" and "pictureText", or "bookTitle" and "bookAuthor" for the cover of a book')

  const text = readText(markdown ?? '')
  if (text.length === 0) problems.push('the text is missing')
  if (problems.length > 0) return { problems }

  const image = hasCover ? { bookTitle: values.bookTitle!, bookAuthor: values.bookAuthor! } : { file: values.picture!, text: values.pictureText! }
  const words = [title, opening, ...text.map(wordsOf)].join(' ').split(/\s+/).filter(Boolean).length
  return { problems, article: { address, title, topic, date, language, opening, minutesToRead: Math.ceil(words / WORDS_PER_MINUTE), image, text } }
}

function isDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`)
  // 30 February becomes 2 March.
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

// Without the additions of GitHub, such as tables: they are no part of an article.
const readText = (markdown: string): ArticleNode[] => blocks(new Lexer({ gfm: false }).lex(markdown))

const element = (tag: ArticleElement['tag'], children: ArticleNode[], more: Partial<ArticleElement> = {}): ArticleElement => ({ tag, ...more, children })
const isEmpty = (token: Token) => token.type === 'space' || token.type === 'def'

/** Paragraphs, headings, lists and quotes. Anything else stays as it was typed (ART:BR11). */
const blocks = (tokens: Token[]): ArticleNode[] =>
  tokens
    .filter((token) => !isEmpty(token))
    .flatMap((token): ArticleNode[] => {
      switch (token.type) {
        case 'paragraph':
          return [element('p', inline(token.tokens!))]
        case 'heading':
          // The title of the article is the only heading of the first level.
          return [element(token.depth <= 2 ? 'h2' : token.depth === 3 ? 'h3' : 'h4', inline(token.tokens!))]
        case 'blockquote':
          return [element('blockquote', blocks(token.tokens!))]
        case 'list': {
          const { ordered, start, items } = token as Tokens.List
          const more = ordered && start !== 1 ? { start: Number(start) } : {}
          return [element(ordered ? 'ol' : 'ul', items.map((item) => element('li', blocks(item.tokens))), more)]
        }
        // The words of an item of a list.
        case 'text':
          return inline(token.tokens ?? [token])
        default:
          return [element('pre', [token.raw.trimEnd()])]
      }
    })

const inline = (tokens: Token[]): ArticleNode[] =>
  tokens.map((token) => {
    switch (token.type) {
      case 'text':
      case 'escape':
        return token.text
      case 'strong':
      case 'em':
        return element(token.type, inline(token.tokens!))
      case 'br':
        return element('br', [])
      case 'link': {
        // An address copied from HTML has "&amp;" for "&".
        const href = token.href.replaceAll('&amp;', '&')
        return isSafe(href) ? element('a', inline(token.tokens!), { href }) : token.raw
      }
      default:
        return token.raw
    }
  })

/**
 * To another site, a mail program, a telephone, or a page of this site. Never something that runs, such as "javascript:", or another site
 * that looks like a page of this one: a browser reads "\" as "/" and leaves out a tab, so "/\example.com" is "//example.com".
 */
const isSafe = (href: string) => /^(https?:\/\/|mailto:|tel:|\/(?![/\\]))\P{Cc}*$/iu.test(href)

const isInline = (node: ArticleNode) => typeof node === 'string' || ['strong', 'em', 'a'].includes(node.tag)

/** The words of a node, with a space where one block ends. */
function wordsOf(node: ArticleNode): string {
  if (typeof node === 'string') return node
  const words = node.children.map(wordsOf).join('')
  return isInline(node) ? words : ` ${words} `
}
