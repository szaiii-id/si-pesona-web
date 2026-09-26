import { redirect } from '@sveltejs/kit';
import { browser } from '$app/environment';
import { get } from 'svelte/store';
import { authService } from '$lib/services/authService';
import {
    authStore,
    isAuthenticated,
    mustChangePassword
} from '$lib/stores/authStore';
import type { LayoutLoad } from './$types';

export const ssr = false;
export const prerender = false;

const PUBLIC_PATHS = ['/', '/login'];
const SESSION_KEY = 'si_pesona_restored';

export const load: LayoutLoad = async ({ url, fetch }) => {
    const path = url.pathname;

    // ─── Restore session SEKALI per session browser ───
    // Pakai sessionStorage — persist antar full page reload
    // (karena ssr=false, module scope tidak cukup)
    if (browser) {
        const alreadyRestored = sessionStorage.getItem(SESSION_KEY);

        if (!alreadyRestored) {
            try {
                const user = await authService.me(fetch);
                authStore.setUser(user);
                sessionStorage.setItem(SESSION_KEY, '1');
            } catch {
                authStore.clear();
                sessionStorage.setItem(SESSION_KEY, '1');
            }
        } else {
            // Sudah pernah restore → pakai state yang ada
            // (tapi karena full reload, state kosong — perlu restore ulang dari cookie)
            // Alternatif: tetap panggil /auth/me, tapi TIDAK redirect loop
            try {
                const user = await authService.me(fetch);
                authStore.setUser(user);
            } catch {
                authStore.clear();
            }
        }
    }

    const authed = get(isAuthenticated);
    const needChange = get(mustChangePassword);
    const isPublic = PUBLIC_PATHS.includes(path);
    const isChangePassword = path === '/change-password';

    // ─── Guard ───
    if (!authed && !isPublic) {
        throw redirect(303, `/login?redirect=${encodeURIComponent(path)}`);
    }

    if (authed && needChange && !isChangePassword) {
        throw redirect(303, '/change-password');
    }

    if (authed && !needChange && path === '/login') {
        throw redirect(303, '/dashboard');
    }

    return {};
};