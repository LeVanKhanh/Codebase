# TpdTemplate.Client

The web client of TpdTemplate: Vue 3, TypeScript, Vite, Nuxt UI and Tailwind CSS, Vue Router, Pinia, TanStack Vue Query, Zod and VueUse.
It covers the example flow of the API: find a product, fill the bag, sign in, register, place an order, cancel it.

## Run it

You need Node.js 24 LTS (`.nvmrc`) or another version allowed by `engines` in `package.json`, and the API running (see the root `README.md`).

```powershell
npm install
```

```powershell
npm run dev
```

Open <http://localhost:5173>. Vite forwards `/api` and `/dev/token` to `https://localhost:7180`, so development needs no CORS set-up.
To use another API, set `API_PROXY_TARGET` before `npm run dev`.

### Sign in with Google

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create an OAuth client of type *Web application*. Under *Authorized
   JavaScript origins* add `http://localhost` and `http://localhost:5173`. No redirect URI and no client secret are needed.
2. Give the client id to the API and to the client, each in its own terminal, then start them as usual:

```powershell
$env:Authentication__Providers__Google__Enabled = 'true'; $env:Authentication__Providers__Google__Audiences__0 = '<client id>'
```

```powershell
$env:VITE_GOOGLE_CLIENT_ID = '<client id>'
```

The button sends no request to the API: it gives the client an ID token, which goes with every call as the bearer token. It lasts one hour.
To be an administrator, add your address to `Authentication:AdminEmails` of the API.

| Command | What it does |
|---|---|
| `npm run build` | Type check, then production build into `dist/`. It stops when an article is not complete |
| `npm run lint` | ESLint. It also checks the import rules of the quick guide |
| `npm test` | Unit and component tests (Vitest, `src/**/*.test.ts` and `build/**/*.test.ts`) |
| `npm run e2e` | End-to-end tests (Playwright, `e2e/`) against the real API |
| `npm run storybook` | Component workshop on port 6006 (`src/**/*.stories.ts`) |
| `npm run chromatic` | Optional visual regression test of the stories. Needs a Chromatic project and `CHROMATIC_PROJECT_TOKEN` |

The end-to-end run starts the API and the client itself, on their own ports and on the database `TpdTemplate_E2E`. Install the browser
once with `npx playwright install chromium`, or use an installed one: `PLAYWRIGHT_CHANNEL=msedge` (or `chrome`).

## Make it your shop

The name, the welcome text, what Home and First visit say, the articles, the address, the opening hours, the languages, the currencies, the pictures, the colours and the font of the headings are in one folder: follow [`src/shared/shop/README.md`](src/shared/shop/README.md).

## Change it

The layout, the rules, what to copy and how to test are in the [front-end quick guide](../../docs/TpdTemplate.Architecture/FrontEnd/quick-guide.md).

## Before the first release

- **Sign-in:** the form exists in development only. Build with `VITE_GOOGLE_CLIENT_ID` for Google, or connect another identity provider in
  `SignInPage.vue` and pass its token to `completeSignIn(token)` there, which also takes on the settings of the user.
- **Hosting:** serve `dist/` with a fallback to `index.html`. On the same origin as the API nothing else is needed. On another origin, build with
  `VITE_API_BASE_URL=https://api.example.com` and add the client's origin to `Cors:AllowedOrigins` of the API.
