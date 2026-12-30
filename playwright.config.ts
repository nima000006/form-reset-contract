import { defineConfig } from '@playwright/test';
const executablePath = process.env.CHROMIUM_EXECUTABLE;
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  workers: 2,
  timeout: 20_000,
  use: {
    baseURL: 'http://127.0.0.1:4177',
    browserName: 'chromium',
    launchOptions: executablePath ? { executablePath, args: ['--no-sandbox'] } : { args: ['--no-sandbox'] },
    viewport: { width: 1200, height: 950 },
  },
  webServer: {
    command: 'npm run preview -- --port 4177 --strictPort',
    url: 'http://127.0.0.1:4177',
    reuseExistingServer: false,
    timeout: 15_000,
  },
});
