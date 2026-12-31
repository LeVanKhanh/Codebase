import { h, type FunctionalComponent, type VNodeChild } from 'vue'
import { RouterLink } from 'vue-router'
import type { ArticleElement, ArticleNode } from '@/shared/shop/article'

const classes: Partial<Record<ArticleElement['tag'], string>> = {
  h2: 'pt-3 font-heading text-2xl/snug font-semibold text-highlighted',
  h3: 'pt-2 font-heading text-xl/snug font-semibold text-highlighted',
  h4: 'pt-1 font-semibold text-highlighted',
  ul: 'list-disc space-y-2 pl-6',
  ol: 'list-decimal space-y-2 pl-6',
  blockquote: 'space-y-4 border-l-4 border-secondary pl-5 font-heading italic',
  strong: 'font-semibold text-highlighted',
  a: 'rounded-sm font-medium text-secondary underline underline-offset-4 outline-offset-2 outline-secondary focus-visible:outline-2',
  // As it was typed, but in the letters of the text: it is no code.
  pre: 'font-sans whitespace-pre-wrap',
}

/** Vue writes every word as text, so nothing that was typed can become an element or run (ART:BR11). */
function render(node: ArticleNode): VNodeChild {
  if (typeof node === 'string') return node
  const { tag, href, start, children } = node
  const content = children.map(render)
  if (tag !== 'a') return h(tag, { class: classes[tag], start }, content)
  if (href!.startsWith('/')) return h(RouterLink, { to: href!, class: classes.a }, () => content)
  const isOtherSite = /^https?:/i.test(href!)
  return h('a', { href, class: classes.a, ...(isOtherSite && { target: '_blank', rel: 'noopener noreferrer' }) }, content)
}

/** The text of an article. */
const ArticleText: FunctionalComponent<{ text: ArticleNode[] }> = ({ text }) => h('div', { class: 'space-y-5 text-lg/[1.8] wrap-break-word' }, text.map(render))
ArticleText.props = ['text']

export default ArticleText
