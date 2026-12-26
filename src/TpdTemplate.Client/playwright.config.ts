import { defineConfig, devices } from '@playwright/test'

// Own ports and own database, so a run never touches the data you develop with.
const API_URL = 'http://localhost:5190'
const CLIENT_URL = 'http://localhost:5174'
const isCi = Boolean(process.env.CI)

export default defineConfig({
  testDir: './e2e',
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  // Each test signs in as its own user, so they can share one database.
  fullyParallel: true,
  // One browser at a time: it shares the computer with the Vite dev server, the API and SQL Server.
  // With two on 4 cores the page froze for up to 15 seconds, and the longest test ran out of time.
  // On a stronger computer: npm run e2e -- --workers=2
  workers: 1,
  reporter: isCi ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: CLIENT_URL, trace: 'retain-on-failure' },
  // PLAYWRIGHT_CHANNEL=msedge or chrome uses an installed browser instead of the downloaded one.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL } }],
  webServer: [
    {
      command: 'dotnet run --project ../TpdTemplate.Api --no-launch-profile',
      url: `${API_URL}/health`,
      timeout: 180_000,
      reuseExistingServer: !isCi,
      env: {
        ASPNETCORE_ENVIRONMENT: 'Development',
        ASPNETCORE_URLS: API_URL,
        ConnectionStrings__Default:
          process.env.E2E_CONNECTION_STRING ??
          'Server=(localdb)\\MSSQLLocalDB;Database=TpdTemplate_E2E;Trusted_Connection=True',
      },
    },
    {
      command: 'npm run dev -- --port 5174',
      url: CLIENT_URL,
      reuseExistingServer: !isCi,
      env: { API_PROXY_TARGET: API_URL },
    },
  ],
})
