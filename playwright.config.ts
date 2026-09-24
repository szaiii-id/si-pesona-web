import { defineConfig, devices } from '@playwright/test';

// ==========================================
// ENVIRONMENT DETECTION
// ==========================================
const isCI = !!process.env.CI;

// ⚠️ Set 1 worker — test jalan sequential, hindari race condition
const WORKERS = 1;

// ==========================================
// KONFIGURASI UTAMA
// ==========================================
export default defineConfig({

    // ----------------------------------------
    // 1. DIREKTORI & POLA TEST
    // ----------------------------------------
    testDir: 'e2e',
    testMatch: /(.+\.)?(test|spec)\.[jt]s/,
    testIgnore: ['**/node_modules/**', '**/dist/**', '**/build/**'],

    // ----------------------------------------
    // 2. TIMEOUT
    // ----------------------------------------
    timeout: 60_000,
    expect: {
        timeout: 10_000,
    },

    // ----------------------------------------
    // 3. EKSEKUSI
    // ----------------------------------------
    fullyParallel: isCI,
    forbidOnly: isCI,
    retries: isCI ? 2 : 1,
    workers: WORKERS,

    // ----------------------------------------
    // 4. REPORTER
    // ----------------------------------------
    reporter: isCI
        ? [
              ['github'],
              ['html', { open: 'never' }],
              ['list'],
          ]
        : [
              ['html', { open: 'on-failure' }],
              ['list'],
          ],

    // ----------------------------------------
    // 5. OUTPUT ARTIFACT
    // ----------------------------------------
    outputDir: 'test-results/',

    // ----------------------------------------
    // 6. PENGATURAN GLOBAL UNTUK SETIAP TEST
    // ----------------------------------------
    use: {
        baseURL: 'http://localhost:5173',

        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',

        actionTimeout: 10_000,
        navigationTimeout: 15_000,

        locale: 'id-ID',
        timezoneId: 'Asia/Jakarta',
        ignoreHTTPSErrors: true,
    },

    // ----------------------------------------
    // 7. AUTO-START SERVER
    // ----------------------------------------
    webServer: [
        {
            command: 'go run cmd/api/main.go',
            cwd: '../backend',
            port: 8080,
            reuseExistingServer: !isCI,
            timeout: 120_000,
            stdout: 'pipe',
            stderr: 'pipe',
        },
        {
            command: 'bun run dev',
            port: 5173,
            reuseExistingServer: !isCI,
            timeout: 120_000,
            stdout: 'pipe',
            stderr: 'pipe',
        },
    ],

    // ----------------------------------------
    // 8. PROJECTS
    // ----------------------------------------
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
                      headless: false,
                      launchOptions: {
                          executablePath: '/usr/bin/brave',
                          args: [
                              '--disable-blink-features=AutomationControlled',
                              '--no-first-run',
                              '--no-default-browser-check',
                              '--disable-infobars',
                              '--disable-notifications',
                              '--disable-popup-blocking',
                          ],
                      },
                  },
              },
          ],
});