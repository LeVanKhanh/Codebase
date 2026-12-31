/** What a card shows of an article, and what the pages need to find it. The build makes it from the file of the article: build/readArticle.ts. */
export interface Article {
  /** The name of its file, and the last part of its address on the site. */
  address: string
  title: string
  /** The `id` of a topic of the shop. */
  topic: string
  /** Such as "2026-12-31". */
  date: string
  /** An ISO 639 code: the title, the opening and the text stay in this language. */
  language: string
  opening: string
  minutesToRead: number
  /** A picture, or the cover of a book that the site draws. */
  image: { url: string; text: string } | { bookTitle: string; bookAuthor: string }
}

/** A piece of the text of an article: words, or an element with what is in it. */
export type ArticleNode = string | ArticleElement

export interface ArticleElement {
  tag: 'p' | 'h2' | 'h3' | 'h4' | 'ul' | 'ol' | 'li' | 'blockquote' | 'strong' | 'em' | 'a' | 'br' | 'pre'
  /** Of a link. */
  href?: string
  /** The first number of a list, when it is not 1. */
  start?: number
  children: ArticleNode[]
}
