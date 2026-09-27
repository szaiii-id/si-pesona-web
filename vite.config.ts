import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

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
        proxy: {
            '/api': {
                // Dinamis dari env — CI set BACKEND_URL=http://localhost:8080
                // Lokal/Docker default: http://sipesona:8080
                target: process.env.BACKEND_URL || 'http://sipesona:8080',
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