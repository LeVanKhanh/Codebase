import type { ArticleNode } from './article'

const files = import.meta.glob<ArticleNode[]>('./articles/**/*.md', { eager: true, query: '?article-text', import: 'default' })

/** The text of each article, by its address. Apart from what a card shows, so that only the page of an article loads it. */
export const articleTexts: Record<string, ArticleNode[]> = Object.fromEntries(
  Object.entries(files).map(([file, text]) => [file.replace(/^.*\/|\.md$/g, ''), text]),
)
