import { writable, derived } from 'svelte/store';
import type { User } from '$lib/types/auth';

interface AuthState {
    user: User | null;
    isRestored: boolean;
}

const authState = writable<AuthState>({
    user: null,
    isRestored: false
});

export const user = derived(authState, ($s) => $s.user);
export const isAuthenticated = derived(authState, ($s) => $s.user !== null);
export const mustChangePassword = derived(
    authState,
    ($s) => $s.user?.must_change_password ?? false
);
export const isRestored = derived(authState, ($s) => $s.isRestored);

export function setUser(newUser: User): void {
    authState.set({
        user: newUser,
        isRestored: true
    });
}

export function clear(): void {
    authState.set({
        user: null,
        isRestored: true
    });
}

export function markPasswordChanged(): void {
    authState.update((s) => {
        if (!s.user) return s;
        return {
            ...s,
            user: { ...s.user, must_change_password: false }
        };
    });
}

export const authStore = {
    subscribe: authState.subscribe,
    setUser,
    clear,
    markPasswordChanged
};