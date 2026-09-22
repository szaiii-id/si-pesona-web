import { writable, derived } from 'svelte/store';
import { browser } from '$app/environment';
import type { User } from '$lib/types/auth';

// ==========================================
// KONSTANTA
// ==========================================
const STORAGE_KEY_TOKEN = 'si_pesona_token';
const STORAGE_KEY_USER = 'si_pesona_user';

// ==========================================
// TIPE STATE
// ==========================================
interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
}

// ==========================================
// HELPER: BACA DARI LOCALSTORAGE
// ==========================================
function loadFromStorage(): AuthState {
    // SSR safety: localStorage hanya ada di browser
    if (!browser) {
        return { user: null, token: null, isAuthenticated: false };
    }

    try {
        const token = localStorage.getItem(STORAGE_KEY_TOKEN);
        const userRaw = localStorage.getItem(STORAGE_KEY_USER);

        if (token && userRaw) {
            const user: User = JSON.parse(userRaw);
            return { user, token, isAuthenticated: true };
        }
    } catch {
        // Kalau parsing gagal (data corrupt), bersihkan storage
        localStorage.removeItem(STORAGE_KEY_TOKEN);
        localStorage.removeItem(STORAGE_KEY_USER);
    }

    return { user: null, token: null, isAuthenticated: false };
}

// ==========================================
// STORE UTAMA
// ==========================================
const authState = writable<AuthState>(loadFromStorage());

// ==========================================
// DERIVED STORES (akses terpisah)
// ==========================================
export const user = derived(authState, ($s) => $s.user);
export const token = derived(authState, ($s) => $s.token);
export const isAuthenticated = derived(authState, ($s) => $s.isAuthenticated);

// ==========================================
// AKSI: LOGIN
// ==========================================
// Dipanggil setelah API login sukses.
export function login(newToken: string, newUser: User) {
    if (browser) {
        localStorage.setItem(STORAGE_KEY_TOKEN, newToken);
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));
    }

    authState.set({
        token: newToken,
        user: newUser,
        isAuthenticated: true
    });
}

// ==========================================
// AKSI: LOGOUT
// ==========================================
export function logout() {
    if (browser) {
        localStorage.removeItem(STORAGE_KEY_TOKEN);
        localStorage.removeItem(STORAGE_KEY_USER);
    }

    authState.set({
        token: null,
        user: null,
        isAuthenticated: false
    });
}

// ==========================================
// HELPER: AMBIL TOKEN LANGSUNG (non-reactive)
// ==========================================
// Dipakai oleh apiClient (di luar konteks Svelte).
export function getToken(): string | null {
    if (!browser) return null;
    return localStorage.getItem(STORAGE_KEY_TOKEN);
}

// ==========================================
// EXPORT STORE (untuk akses via $authStore)
// ==========================================
export const authStore = {
    subscribe: authState.subscribe,
    login,
    logout
};