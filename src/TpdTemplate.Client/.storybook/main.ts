import type { StorybookConfig } from '@storybook/vue3-vite'

// Storybook reuses vite.config.ts, so Nuxt UI, Tailwind and the "@" alias work here without a second set-up.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: '@storybook/vue3-vite',
}

export default config
