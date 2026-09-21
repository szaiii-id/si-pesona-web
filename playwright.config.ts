import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
    use: {
        baseURL: 'http://localhost:5173',
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },

    // ⚡ AUTO-START: Backend Go + Frontend SvelteKit
    webServer: [
        // 1. Backend Go — API di :8080
        {
            command: 'go run cmd/api/main.go',
            cwd: '../backend', // PENTING: Jalankan command langsung dari dalam folder backend
            port: 8080,
            reuseExistingServer: !isCI,
            timeout: 120_000,
        },
        // 2. Frontend SvelteKit — UI di :5173
        {
            command: 'bun run dev',
            // cwd: '.', // Defaultnya sudah di folder frontend
            port: 5173,
            reuseExistingServer: !isCI,
            timeout: 120_000,
        },
    ],

    testDir: 'e2e',
    testMatch: /(.+\.)?(test|spec)\.[jt]s/,

    // Timeout per test — default 30s, naikkan kalau perlu
    timeout: 60_000,

    // ⚡ RETRY — handle flaky test
    retries: isCI ? 2 : 1,

    projects: isCI
        ? [
              {
                  name: 'chromium',
                  use: { ...devices['Desktop Chrome'] },
              },
              {
                  name: 'firefox',
                  use: { ...devices['Desktop Firefox'] },
              },
              {
                  name: 'webkit',
                  use: { ...devices['Desktop Safari'] },
              },
          ]
        : [
              {
                  name: 'Brave',
                  use: {
                      ...devices['Desktop Chrome'],
                      // ⚡ Headed di lokal untuk debugging
                      headless: false,
                      launchOptions: {
                          executablePath: '/usr/bin/brave',
                      },
                  },
              },
          ],
});