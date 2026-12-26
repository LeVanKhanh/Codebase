# TpdTemplate.Client

The web client of TpdTemplate: Vue 3, TypeScript, Vite, Nuxt UI and Tailwind CSS, Vue Router, Pinia, TanStack Vue Query, Zod and VueUse.
It covers the example flow of the API: sign in, find a product, fill the cart, register, place an order, cancel it.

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
| `npm run build` | Type check, then production build into `dist/` |
| `npm run lint` | ESLint. It also checks the import direction below |
| `npm test` | Unit and component tests (Vitest, `src/**/*.test.ts`) |
| `npm run e2e` | End-to-end tests (Playwright, `e2e/`) against the real API |
| `npm run storybook` | Component workshop on port 6006 (`src/**/*.stories.ts`) |
| `npm run chromatic` | Optional visual regression test of the stories. Needs a Chromatic project and `CHROMATIC_PROJECT_TOKEN` |

The end-to-end run starts the API and the client itself, on their own ports and on the database `TpdTemplate_E2E`. Install the browser
once with `npx playwright install chromium`, or use an installed one: `PLAYWRIGHT_CHANNEL=msedge` (or `chrome`).

## Layout

Imports point one way, and ESLint checks it: `app` → `features` → `shared`.

| Path | Role |
|---|---|
| `src/main.ts` | Composition root: creates the plugins and connects the session to the HTTP client |
| `src/app` | Shell, routes, Vue Query defaults, global CSS |
| `src/features/<area>` | One folder per area: pages, components, `api.ts` (Zod schemas and requests), `queries.ts` (Vue Query) |
| `src/shared` | HTTP client, `ApiError`, formatting, components without business meaning |

## Rules

- **Server data lives in Vue Query, client data in Pinia.** Never copy an API answer into a store. The cart keeps a product only to display it.
- **Every answer goes through a Zod schema** in `api.ts`, and its type is inferred from it. A changed contract fails there, with a clear message.
- **Branch on `ApiError.code`**, never on the message: the codes are the contract of the API.
- **Client validation only saves a round trip.** The API decides, so always show its refusal (`ErrorAlert`).
- **A mutation invalidates what it changed**, by key prefix (`productKeys.all`).
- **Filters live in the URL**, so a list can be shared and reloaded.
- **A route requires a signed-in user** unless its `meta` says `allowAnonymous`, like the API.
- Never use `v-html`: the token is in `sessionStorage`, where injected script could read it.
- Nuxt UI components (`U…`) are registered automatically; every function is imported explicitly. `components.d.ts` is generated: commit it.

## Add a feature

1. Create `src/features/<area>/api.ts` with the schemas and requests, then `queries.ts`.
2. Write the components, with a story for each one that has several states.
3. Write the page and add its route in `src/app/router.ts`.
4. Test the logic with Vitest. Add an end-to-end test only for a journey that matters.

## Before the first release

- **Sign-in:** the form exists in development only. Build with `VITE_GOOGLE_CLIENT_ID` for Google, or connect another identity provider in
  `SignInPage.vue` and pass its token to `session.signIn(token)`.
- **Hosting:** serve `dist/` with a fallback to `index.html`. On the same origin as the API nothing else is needed. On another origin, build with
  `VITE_API_BASE_URL=https://api.example.com` and add the client's origin to `Cors:AllowedOrigins` of the API.
