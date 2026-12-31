import type { Article } from './article'

/** The articles in the folder "articles", in no order. The build has checked them: build/articles.ts. */
export const articles: Article[] = Object.values(import.meta.glob<Article>('./articles/**/*.md', { eager: true, import: 'default' }))
