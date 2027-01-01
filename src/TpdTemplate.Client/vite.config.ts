import { fileURLToPath } from 'node:url'
import ui from '@nuxt/ui/vite'
import vue from '@vitejs/plugin-vue'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { articles } from './build/articles.ts'
import { shop } from './src/shared/shop/shop.ts'

// The browser only talks to Vite, which forwards these paths to the API: no CORS set-up in development.
const target = process.env.API_PROXY_TARGET ?? 'https://localhost:7180'
// The ASP.NET Core development certificate is self-signed.
const proxy = Object.fromEntries(['/api', '/dev/token'].map((path) => [path, { target, secure: false }]))

// The tab shows the name of the shop from the start, before the router adds the title of the page.
const shopTitle: Plugin = {
  name: 'shop-title',
  transformIndexHtml: () => [
    { tag: 'title', children: shop.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;'), injectTo: 'head' },
  ],
}

export default defineConfig({
  plugins: [
    vue(),
    shopTitle,
    articles({ folder: fileURLToPath(new URL('./src/shared/shop/articles', import.meta.url)), shop }),
    ui({
      // Components are registered on use; functions are imported explicitly, so a reader sees where they come from.
      autoImport: false,
      // src/shared/appearance.ts does it: theirs cannot tell a default of the site from a choice.
      colorMode: false,
      // Icons used in the source go into the bundle instead of being fetched from a public service at runtime.
      icon: { clientBundle: { scan: true } },
      ui: {
        // Defined in src/shared/shop/colors.css. The greys are warm: the standard ones look blue on the background of the shop.
        colors: { primary: 'shop-primary', secondary: 'shop-secondary', neutral: 'stone' },
        // The standard hover shade (75 %) makes the text on the button hard to read, and the standard focus ring (25 %) is hard to see.
        // The gap sets the ring apart from a button of the same colour.
        button: {
          compoundVariants: [
            { color: 'primary', class: 'outline-primary outline-offset-2 focus-visible:outline-2' },
            { color: 'secondary', class: 'outline-secondary outline-offset-2 focus-visible:outline-2' },
            { color: 'neutral', class: 'outline-inverted outline-offset-2 focus-visible:outline-2' },
            { color: 'error', class: 'outline-error outline-offset-2 focus-visible:outline-2' },
            { color: 'primary', variant: 'solid', class: 'hover:bg-primary/90 active:bg-primary/90' },
          ],
        },
        // Large enough for a thumb. The margin gives the space back, so the icon stays where it was.
        toast: { slots: { close: '-m-3 size-11 justify-center' } },
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Google's sign-in button needs this policy on http://localhost.
  server: { port: 5173, strictPort: true, proxy, headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' } },
  // The entry holds Vue, the router and the Nuxt UI shell (about 190 kB gzipped); pages are separate chunks.
  build: { chunkSizeWarningLimit: 650 },
  test: { environment: 'jsdom', include: ['src/**/*.test.ts', 'build/**/*.test.ts'], restoreMocks: true, unstubGlobals: true },
})
