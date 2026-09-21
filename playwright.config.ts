import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
    // 1. Tambahkan konfigurasi baseURL agar page.goto('/') mengarah ke port dev
    use: {
        baseURL: 'http://localhost:5173',
    },

    webServer: {
        // 2. Ubah command dari build & preview menjadi mode development
        command: 'bun run dev',
        port: 5173,
        reuseExistingServer: !isCI,
    },
    
    testDir: 'e2e',
    testMatch: /(.+\.)?(test|spec)\.[jt]s/,
    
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
                    }
                }
            },
          ],
});