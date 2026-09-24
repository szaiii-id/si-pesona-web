import { defineConfig, devices } from '@playwright/test';

// ==========================================
// ENVIRONMENT DETECTION
// ==========================================
const isCI = !!process.env.CI;

// ==========================================
// WORKERS
// ==========================================
// CI  : 4 worker (paralel), tapi tetap fullyParallel=false
// Lokal: 1 worker (sequential, hindari race condition)
const WORKERS = isCI ? 4 : 1;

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
    timeout: 60_000,               // per test
    globalTimeout: 30 * 60_000,    // total max 30 menit
    expect: {
        timeout: 10_000,           // per assertion
    },

    // ----------------------------------------
    // 3. EKSEKUSI
    // ----------------------------------------
    // fullyParallel = false → urutan test dalam 1 file tetap
    // sesuai urutan penulisan. Test antar-file tetap bisa
    // paralel kalau workers > 1.
    fullyParallel: false,

    forbidOnly: isCI,
    retries: isCI ? 2 : 0,          // lokal: 0 retry (langsung ketahuan kalau flaky)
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
        // Pakai env var supaya fleksibel (bisa override saat CI/staging)
        baseURL: process.env.BASE_URL ?? 'http://localhost:5173',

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
            // CI  : build binary sekali, jalankan (cepat)
            // Lokal: go run (praktis)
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