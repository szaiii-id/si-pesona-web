import { defineConfig, devices } from '@playwright/test';

// ==========================================
// ENVIRONMENT DETECTION
// ==========================================
const isCI = !!process.env.CI;

// ==========================================
// WORKERS
// ==========================================
// FASE 1: 1 worker di CI (sudah ada globalSetup seed).
// Alasan: backend pakai DB bersama, 4 worker menyebabkan
// race condition (409 duplikat, dropdown kosong).
// Setelah isolasi DB per worker selesai, naikkan ke 4.
const WORKERS = 1;

// ==========================================
// TIMEOUT (CI lebih lambat, beri ruang lebih)
// ==========================================
const TEST_TIMEOUT   = isCI ? 90_000 : 60_000;
const ACTION_TIMEOUT = isCI ? 20_000 : 10_000;
const NAV_TIMEOUT    = isCI ? 30_000 : 15_000;
const EXPECT_TIMEOUT = isCI ? 20_000 : 10_000;

// ==========================================
// KONFIGURASI UTAMA
// ==========================================
export default defineConfig({

    // 1. DIREKTORI & POLA TEST
    testDir: 'e2e',
    testMatch: /(.+\.)?(test|spec)\.[jt]s/,
    testIgnore: ['**/node_modules/**', '**/dist/**', '**/build/**'],

    // ✅ GLOBAL SETUP — seed master data sebelum test
    globalSetup: './e2e/global-setup.ts',

    // 2. TIMEOUT
    timeout: TEST_TIMEOUT,
    globalTimeout: 45 * 60_000,
    expect: { timeout: EXPECT_TIMEOUT },

    // 3. EKSEKUSI
    fullyParallel: false,
    forbidOnly: isCI,
    retries: isCI ? 1 : 0,
    workers: WORKERS,

    // 4. FAIL FAST
    maxFailures: isCI ? 3 : 0,

    // 5. REPORTER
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

    // 6. OUTPUT ARTIFACT
    outputDir: 'test-results/',

    // 7. PENGATURAN GLOBAL
    use: {
        baseURL: process.env.BASE_URL ?? 'http://localhost:5173',
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',

        actionTimeout: ACTION_TIMEOUT,
        navigationTimeout: NAV_TIMEOUT,

        locale: 'id-ID',
        timezoneId: 'Asia/Jakarta',
        ignoreHTTPSErrors: true,
    },

    // 8. AUTO-START SERVER
    webServer: [
        {
            command: isCI
                ? 'go build -o /tmp/si-pesona-api ./cmd/api && /tmp/si-pesona-api'
                : 'go run cmd/api/main.go',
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

    // 9. PROJECTS
    projects: isCI
        ? [
              { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
              { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
              { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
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