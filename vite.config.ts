import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
    plugins: [
        tailwindcss(),
        sveltekit({
            compilerOptions: {
                // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
                runes: ({ filename }) =>
                    filename.split(/[/\\]/).includes('node_modules') ? undefined : true
            },
            adapter: adapter({
                fallback: 'index.html', 
                strict: true
            })
        })
    ],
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
                    name: 'server',
                    environment: 'node',
                    include: ['src/**/*.{test,spec}.{js,ts}'],
                    exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'src/**/*.e2e.{js,ts,svelte}']
                }
            }
        ]
    }
});