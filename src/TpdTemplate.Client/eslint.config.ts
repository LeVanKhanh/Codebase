import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import storybook from 'eslint-plugin-storybook'
import vue from 'eslint-plugin-vue'

const layer = (files: string, forbidden: string[], message: string) => ({
  files: [files],
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group: forbidden, message }] }] as ['error', object] },
})

export default defineConfigWithVueTs(
  { ignores: ['dist', 'storybook-static', 'playwright-report', 'test-results', '**/*.d.ts'] },
  vue.configs['flat/recommended'],
  vueTsConfigs.recommended,
  storybook.configs['flat/recommended'],
  {
    rules: {
      // Layout is the editor's job, not a review topic.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/require-default-prop': 'off',
      'vue/no-v-html': 'error',
    },
  },
  // Imports point one way: app -> features -> shared.
  layer('src/shared/**', ['@/features/*', '@/app/*'], 'shared/ knows nothing about features or the app.'),
  layer('src/features/**', ['@/app/*'], 'A feature does not depend on the application shell.'),
)
