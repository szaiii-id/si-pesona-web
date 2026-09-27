import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

const isCI = !!process.env.CI;

export default defineConfig({
    envDir: '../',

    plugins: [
        tailwindcss(),
        sveltekit({
            compilerOptions: {
                runes: ({ filename }) =>
                    filename.split(/[/\\]/).includes('node_modules') ? undefined : true
            },
            adapter: adapter({
                fallback: 'index.html',
                strict: true
            })
        })
    ],

    server: {
        // ✅ Paksa Vite listen di host yang sama dengan yang diakses Playwright.
        //    CI: 127.0.0.1 (hindari isu IPv6 ::1)
        //    Lokal: localhost (default, nyaman)
        host: isCI ? '127.0.0.1' : 'localhost',
        port: 5173,
        strictPort: true,

        proxy: {
            '/api': {
                // Di CI: BACKEND_URL di-set oleh playwright.config.ts = http://127.0.0.1:8081
                // Di lokal: default http://localhost:8080 (via .env)
                // Di Docker: default http://sipesona:8080
                target: process.env.BACKEND_URL || 'http://localhost:8080',
                changeOrigin: true,
                secure: false
            }
        }
    },

    test: {
        expect: { requireAssertions: true },
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{js,ts,svelte}'],
            exclude: [
                'src/**/*.test.{js,ts,svelte}',
                'src/**/*.spec.{js,ts,svelte}',
                'src/**/*.e2e.{js,ts,svelte}',
                'e2e/**'
            ]
        },
        projects: [
            {
                extends: './vite.config.ts',
                test: {
                    name: 'logic',
                    environment: 'jsdom',
                    include: [
                        'src/lib/api/**/*.test.ts',
                        'src/lib/services/**/*.test.ts',
                        'src/lib/stores/**/*.test.ts'
                    ]
                }
            },
            {
                extends: './vite.config.ts',
                test: {
                    name: 'ui',
                    environment: 'jsdom',
                    setupFiles: ['./src/vitest-setup.ts'],
                    include: ['src/lib/components/**/*.test.ts', 'src/routes/**/*.test.ts']
                },
                resolve: {
                    conditions: ['mode=test', 'browser']
                }
            }
        ]
    }
});