import { redirect } from '@sveltejs/kit';
import { browser } from '$app/environment';
import { get } from 'svelte/store';
import { authService } from '$lib/services/authService';
import {
    authStore,
    isAuthenticated,
    mustChangePassword,
    isRestored
} from '$lib/stores/authStore';
import type { LayoutLoad } from './$types';

const PUBLIC_PATHS = ['/', '/login'];

export const load: LayoutLoad = async ({ url, fetch }) => {
    const path = url.pathname;

    if (browser && !get(isRestored)) {
        try {
            const user = await authService.me(fetch);
            authStore.setUser(user);
        } catch {
            authStore.clear();
        }
    }

    const authed = get(isAuthenticated);
    const needChange = get(mustChangePassword);
    const isPublic = PUBLIC_PATHS.includes(path);
    const isChangePassword = path === '/change-password';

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