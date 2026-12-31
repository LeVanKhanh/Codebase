import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { articles } from '@/shared/shop/articles'
import ArticleCard from './ArticleCard.vue'

const meta = { component: ArticleCard, args: { heading: 'h2' } } satisfies Meta<typeof ArticleCard>
export default meta
type Story = StoryObj<typeof meta>

const article = {
  address: 'iced-coffee',
  title: 'What is in a glass of iced coffee?',
  topic: 'coffee',
  date: '2026-12-31',
  language: 'en',
  opening: 'The same coffee, but the first sip is another one: it depends on when the ice goes in.',
  minutesToRead: 3,
  image: { bookTitle: 'The Secret Garden', bookAuthor: 'F. H. Burnett' },
}

export const WithPicture: Story = { args: { article: articles.find(({ image }) => 'url' in image) ?? article } }
export const WithCover: Story = { args: { article } }
/** A long title makes the book higher. */
export const WithLongCover: Story = {
  args: { article: { ...article, image: { bookTitle: 'The Wonderful Wizard of Oz and Other Stories', bookAuthor: 'Lyman Frank Baum' } } },
}
export const PictureNotLoaded: Story = { args: { article: { ...article, image: { url: '/not-there.webp', text: 'Iced coffee' } } } }
