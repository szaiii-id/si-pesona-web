import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    webServer: {
        command: 'bun run build && bun run preview',
        port: 4173
    },
    testDir: 'e2e',
    testMatch: /(.+\.)?(test|spec)\.[jt]s/,
    projects: [
        {
            name: 'Brave',
            use: {
                ...devices['Desktop Chrome'],
                headless: false, 
                launchOptions: {
                    executablePath: '/usr/bin/brave', 
                }
            }
        }
    ]
});