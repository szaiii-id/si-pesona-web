import { defineConfig, devices } from '@playwright/test';

import {
    isCI,
    SHARD_INDEX,
    BACKEND_PORT,
    FRONTEND_PORT,
    BACKEND_URL,
    FRONTEND_URL,
} from './e2e/config';

// ==========================================
// CATATAN: loadEnv() SUDAH dijalankan di e2e/config.ts
// ==========================================
// Jangan panggil loadEnv() di sini — akan race dengan import
// e2e/config.ts yang di-hoist oleh ESM. Lihat komentar di
// e2e/config.ts untuk detail.

// ==========================================
// WORKERS
// ==========================================
const WORKERS = 1;

// ==========================================
// TIMEOUT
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

    // ✅ GLOBAL SETUP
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
        baseURL: FRONTEND_URL,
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
            port: BACKEND_PORT,
            reuseExistingServer: !isCI,
            timeout: 120_000,
            stdout: 'pipe',
            stderr: 'pipe',
            env: {
                // Di lokal: dari .env (loadEnv di e2e/config.ts)
                // Di CI: dari GitHub Actions env
                DATABASE_URL: process.env.DATABASE_URL || '',
                PORT: String(BACKEND_PORT),
                JWT_SECRET: process.env.JWT_SECRET || '',
                JWT_EXPIRY_HOURS: process.env.JWT_EXPIRY_HOURS || '24',
                APP_ENV: process.env.APP_ENV || 'development',
            },
        },
        {
            // Kirim BACKEND_URL ke Vite dev server supaya proxy /api → backend port yang benar
            command: `BACKEND_URL=${BACKEND_URL} bun run dev --port ${FRONTEND_PORT}`,
            port: FRONTEND_PORT,
            reuseExistingServer: !isCI,
            timeout: 120_000,
            stdout: 'pipe',
            stderr: 'pipe',
            env: {
                BACKEND_URL: BACKEND_URL,
            },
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