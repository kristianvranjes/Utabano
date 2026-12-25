import { defineConfig, devices } from '@playwright/test'
// Testira izgrađenu stranicu, jer service worker i PDF postoje samo u njoj: prvo npm run build.
export default defineConfig({
  testDir: 'testovi',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  workers: 4,
  use: { baseURL: 'http://localhost:4398/Utabano/', locale: 'hr-HR' },
  projects: [
    { name: 'mobitel', use: { ...devices['Pixel 7'] } },
    { name: 'racunalo', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: { command: 'npx astro preview --port 4398', url: 'http://localhost:4398/Utabano/', reuseExistingServer: !process.env.CI },
})
