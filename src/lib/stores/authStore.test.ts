import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';

// ==========================================
// MOCK DEPENDENCIES
// ==========================================
// Mock $app/environment — set browser = true
vi.mock('$app/environment', () => ({
    browser: true
}));

// Mock localStorage (happy-dom biasanya sudah sediakan, tapi kita kontrol penuh)
const localStorageMock = (() => {
    let store: Record<string, string> = {};
    return {
        getItem: vi.fn((key: string) => store[key] ?? null),
        setItem: vi.fn((key: string, value: string) => {
            store[key] = value;
        }),
        removeItem: vi.fn((key: string) => {
            delete store[key];
        }),
        clear: vi.fn(() => {
            store = {};
        }),
        _getStore: () => store
    };
})();

vi.stubGlobal('localStorage', localStorageMock);

// ==========================================
// IMPORT SETELAH MOCK
// ==========================================
// Karena authStore.ts membaca localStorage di module load,
// kita perlu import setelah mock terpasang.
import {
    user,
    token,
    isAuthenticated,
    authStore,
    login,
    logout,
    getToken
} from './authStore';

const STORAGE_KEY_TOKEN = 'si_pesona_token';
const STORAGE_KEY_USER = 'si_pesona_user';

// Helper: user dummy
const dummyUser = {
    id: 1,
    nip: 'admin',
    role: 'admin',
    is_active: true
};

describe('Auth Store Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorageMock.clear();
        // Reset store ke state awal (logout)
        logout();
        // Clear lagi untuk bersihkan efek logout
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // =========================================
    // 1. INITIAL STATE
    // =========================================
    it('initial state: belum login (semua kosong)', () => {
        expect(get(user)).toBeNull();
        expect(get(token)).toBeNull();
        expect(get(isAuthenticated)).toBe(false);
    });

    it('initial state: authStore.subscribe juga bekerja', () => {
        const state = get(authStore);
        expect(state.user).toBeNull();
        expect(state.token).toBeNull();
        expect(state.isAuthenticated).toBe(false);
    });

    // =========================================
    // 2. LOGIN — STATE
    // =========================================
    it('login: harus update state user, token, isAuthenticated', () => {
        login('test-token-abc', dummyUser);

        expect(get(token)).toBe('test-token-abc');
        expect(get(user)).toEqual(dummyUser);
        expect(get(isAuthenticated)).toBe(true);
    });

    // =========================================
    // 3. LOGIN — LOCALSTORAGE
    // =========================================
    it('login: harus simpan token & user ke localStorage', () => {
        login('test-token-abc', dummyUser);

        expect(localStorageMock.setItem).toHaveBeenCalledWith(
            STORAGE_KEY_TOKEN,
            'test-token-abc'
        );
        expect(localStorageMock.setItem).toHaveBeenCalledWith(
            STORAGE_KEY_USER,
            JSON.stringify(dummyUser)
        );
        expect(localStorageMock.setItem).toHaveBeenCalledTimes(2);
    });

    it('login: token yang disimpan bisa dibaca lagi via getToken()', () => {
        login('my-token', dummyUser);

        expect(getToken()).toBe('my-token');
        expect(localStorageMock.getItem).toHaveBeenCalledWith(STORAGE_KEY_TOKEN);
    });

    // =========================================
    // 4. LOGOUT — STATE
    // =========================================
    it('logout: harus reset state jadi kosong', () => {
        login('test-token', dummyUser);
        expect(get(isAuthenticated)).toBe(true);

        logout();

        expect(get(token)).toBeNull();
        expect(get(user)).toBeNull();
        expect(get(isAuthenticated)).toBe(false);
    });

    // =========================================
    // 5. LOGOUT — LOCALSTORAGE
    // =========================================
    it('logout: harus hapus token & user dari localStorage', () => {
        login('test-token', dummyUser);
        vi.clearAllMocks(); // clear spy dari login

        logout();

        expect(localStorageMock.removeItem).toHaveBeenCalledWith(STORAGE_KEY_TOKEN);
        expect(localStorageMock.removeItem).toHaveBeenCalledWith(STORAGE_KEY_USER);
        expect(localStorageMock.removeItem).toHaveBeenCalledTimes(2);
    });

    it('logout: getToken() harus return null', () => {
        login('test-token', dummyUser);

        logout();

        expect(getToken()).toBeNull();
    });

    // =========================================
    // 6. GET TOKEN
    // =========================================
    it('getToken: harus return null jika belum login', () => {
        expect(getToken()).toBeNull();
    });

    it('getToken: harus return token setelah login', () => {
        login('abc-123', dummyUser);
        expect(getToken()).toBe('abc-123');
    });

    // =========================================
    // 7. MULTIPLE LOGIN
    // =========================================
    it('login berkali-kali: harus overwrite state sebelumnya', () => {
        const user2 = { id: 2, nip: 'user2', role: 'pegawai', is_active: true };

        login('token-1', dummyUser);
        login('token-2', user2);

        expect(get(token)).toBe('token-2');
        expect(get(user)).toEqual(user2);
        expect(get(isAuthenticated)).toBe(true);
    });

    // =========================================
    // 8. SUBSCRIBE REACTIVITY
    // =========================================
    it('subscribe: harus ter-trigger saat login', () => {
        const states: any[] = [];
        const unsubscribe = authStore.subscribe((s) => states.push(s));

        login('token-x', dummyUser);

        // Minimal: initial state + state setelah login
        expect(states.length).toBeGreaterThanOrEqual(2);
        expect(states[states.length - 1].isAuthenticated).toBe(true);
        expect(states[states.length - 1].token).toBe('token-x');

        unsubscribe();
    });

    it('subscribe: harus ter-trigger saat logout', () => {
        login('token-x', dummyUser);

        const states: any[] = [];
        const unsubscribe = authStore.subscribe((s) => states.push(s));

        logout();

        expect(states[states.length - 1].isAuthenticated).toBe(false);
        expect(states[states.length - 1].token).toBeNull();

        unsubscribe();
    });

    // =========================================
    // 9. DERIVED STORES SYNC
    // =========================================
    it('derived user: harus sinkron dengan authStore', () => {
        login('token-a', dummyUser);

        let currentUser: any;
        const unsubscribe = user.subscribe((u) => { currentUser = u; });

        expect(currentUser).toEqual(dummyUser);
        unsubscribe();
    });

    it('derived token: harus sinkron dengan authStore', () => {
        login('token-b', dummyUser);

        let currentToken: string | null = null;
        const unsubscribe = token.subscribe((t) => { currentToken = t; });

        expect(currentToken).toBe('token-b');
        unsubscribe();
    });

    it('derived isAuthenticated: harus sinkron dengan authStore', () => {
        login('token-c', dummyUser);

        let currentAuth: boolean | undefined;
        const unsubscribe = isAuthenticated.subscribe((a) => { currentAuth = a; });

        expect(currentAuth).toBe(true);
        unsubscribe();
    });

    // =========================================
    // 10. STATE TRANSITIONS
    // =========================================
    it('state transition: null → login → logout → login lagi', () => {
        // Awal: belum login
        expect(get(isAuthenticated)).toBe(false);

        // Login
        login('token-1', dummyUser);
        expect(get(isAuthenticated)).toBe(true);
        expect(getToken()).toBe('token-1');

        // Logout
        logout();
        expect(get(isAuthenticated)).toBe(false);
        expect(getToken()).toBeNull();

        // Login lagi
        login('token-2', dummyUser);
        expect(get(isAuthenticated)).toBe(true);
        expect(getToken()).toBe('token-2');
    });

    // =========================================
    // 11. LOCALSTORAGE PERSISTENCE
    // =========================================
    it('login: token di localStorage bisa diambil kembali', () => {
        login('persist-token', dummyUser);

        // Simulasi getToken langsung dari localStorage
        const stored = localStorageMock.getItem(STORAGE_KEY_TOKEN);
        expect(stored).toBe('persist-token');
    });

    it('login: user di localStorage tersimpan sebagai JSON', () => {
        login('token', dummyUser);

        const stored = localStorageMock.getItem(STORAGE_KEY_USER);
        expect(stored).toBeTruthy();

        const parsed = JSON.parse(stored!);
        expect(parsed).toEqual(dummyUser);
    });

    it('logout: semua data di localStorage bersih', () => {
        login('token', dummyUser);
        logout();

        expect(localStorageMock.getItem(STORAGE_KEY_TOKEN)).toBeNull();
        expect(localStorageMock.getItem(STORAGE_KEY_USER)).toBeNull();
    });

    // =========================================
    // 12. EDGE CASE
    // =========================================
    it('login: harus bisa handle user dengan field lengkap', () => {
        const fullUser = {
            id: 99,
            nip: '199001012015011001',
            role: 'pimpinan',
            is_active: true
        };

        login('full-token', fullUser);

        expect(get(user)).toEqual(fullUser);
        expect(get(user)?.role).toBe('pimpinan');
    });

    it('login: dengan token panjang tetap bekerja', () => {
        const longToken = 'a'.repeat(500);
        login(longToken, dummyUser);

        expect(getToken()).toBe(longToken);
        expect(getToken()?.length).toBe(500);
    });

    it('logout: bisa dipanggil tanpa login sebelumnya (idempotent)', () => {
        // Awal belum login
        expect(() => logout()).not.toThrow();
        expect(get(isAuthenticated)).toBe(false);

        // Logout lagi — tetap aman
        expect(() => logout()).not.toThrow();
        expect(get(isAuthenticated)).toBe(false);
    });
});