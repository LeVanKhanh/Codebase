import { shop, type ShopText } from '@/shared/shop/shop'
import type { Article } from '@/shared/shop/article'
import { articles } from '@/shared/shop/articles'

/** Without any article nothing on the site leads to them. */
export const hasArticles = (): boolean => articles.length > 0

export const findArticle = (address: string): Article | undefined => articles.find((article) => article.address === address)

/** The articles of a topic, or all of them. The newest first, and those of one day by their titles. */
export function articlesOf(topic?: string): Article[] {
  const { compare } = new Intl.Collator(shop.languages[0])
  return articles
    .filter((article) => topic === undefined || article.topic === topic)
    .sort((a, b) => compare(b.date, a.date) || compare(a.title, b.title))
}

/** The topics that have an article, in the order of the shop. */
export const usedTopics = () => shop.articleTopics.filter(({ id }) => articles.some((article) => article.topic === id))

/** The address is user input: a topic that has no button counts as all of them. */
export const parseTopic = (value: unknown): string | undefined => usedTopics().find(({ id }) => id === value)?.id

export const topicName = (topic: string): ShopText => shop.articleTopics.find(({ id }) => id === topic)?.name ?? topic
