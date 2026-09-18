import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
    webServer: {
        command: 'bun run build && bun run preview',
        port: 4173,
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