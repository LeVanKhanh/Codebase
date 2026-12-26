import { fileURLToPath } from 'node:url'
import ui from '@nuxt/ui/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// The browser only talks to Vite, which forwards these paths to the API: no CORS set-up in development.
const target = process.env.API_PROXY_TARGET ?? 'https://localhost:7180'
// The ASP.NET Core development certificate is self-signed.
const proxy = Object.fromEntries(['/api', '/dev/token'].map((path) => [path, { target, secure: false }]))

export default defineConfig({
  plugins: [
    vue(),
    ui({
      // Components are registered on use; functions are imported explicitly, so a reader sees where they come from.
      autoImport: false,
      // Icons used in the source go into the bundle instead of being fetched from a public service at runtime.
      icon: { clientBundle: { scan: true } },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Google's sign-in button needs this policy on http://localhost.
  server: { port: 5173, strictPort: true, proxy, headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' } },
  // The entry holds Vue, the router and the Nuxt UI shell (about 170 kB gzipped); pages are separate chunks.
  build: { chunkSizeWarningLimit: 600 },
  test: { environment: 'jsdom', include: ['src/**/*.test.ts'], restoreMocks: true, unstubGlobals: true },
})
