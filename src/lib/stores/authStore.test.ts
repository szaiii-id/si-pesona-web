import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';

// ==========================================
// MOCK DEPENDENCIES
// ==========================================
// Mock $app/environment — set browser = true
vi.mock('$app/environment', () => ({
    browser: true
}));

// ==========================================
// IMPORT SETELAH MOCK
// ==========================================
import {
    user,
    isAuthenticated,
    mustChangePassword,
    isRestored,
    authStore,
    setUser,
    clear,
    markPasswordChanged
} from './authStore';

// Helper: user dummy (sesuai tipe User di $lib/types/auth)
const dummyUser = {
    id: 1,
    pegawai_id: 1,
    nip: 'admin',
    nama: 'Admin',
    role: 'admin',
    is_active: true,
    must_change_password: false
};

const dummyUserMustChangePassword = {
    ...dummyUser,
    must_change_password: true
};

describe('Auth Store Unit Tests', () => {
    beforeEach(() => {
        // Reset store ke state awal (clear)
        clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // =========================================
    // 1. INITIAL STATE
    // =========================================
    it('initial state: belum login (user null, isRestored true setelah clear)', () => {
        expect(get(user)).toBeNull();
        expect(get(isAuthenticated)).toBe(false);
        expect(get(mustChangePassword)).toBe(false);
    });

    it('initial state: authStore.subscribe juga bekerja', () => {
        const state = get(authStore);
        expect(state.user).toBeNull();
        expect(state.isRestored).toBe(true);
    });

    // =========================================
    // 2. SET USER — STATE
    // =========================================
    it('setUser: harus update state user & isAuthenticated', () => {
        setUser(dummyUser);

        expect(get(user)).toEqual(dummyUser);
        expect(get(isAuthenticated)).toBe(true);
        expect(get(isRestored)).toBe(true);
    });

    it('setUser: mustChangePassword harus sesuai field user', () => {
        setUser(dummyUser);
        expect(get(mustChangePassword)).toBe(false);

        setUser(dummyUserMustChangePassword);
        expect(get(mustChangePassword)).toBe(true);
    });

    // =========================================
    // 3. CLEAR — STATE
    // =========================================
    it('clear: harus reset state jadi kosong', () => {
        setUser(dummyUser);
        expect(get(isAuthenticated)).toBe(true);

        clear();

        expect(get(user)).toBeNull();
        expect(get(isAuthenticated)).toBe(false);
        expect(get(mustChangePassword)).toBe(false);
    });

    it('clear: isRestored tetap true setelah clear', () => {
        setUser(dummyUser);
        clear();

        expect(get(isRestored)).toBe(true);
    });

    // =========================================
    // 4. MARK PASSWORD CHANGED
    // =========================================
    it('markPasswordChanged: harus set must_change_password = false', () => {
        setUser(dummyUserMustChangePassword);
        expect(get(mustChangePassword)).toBe(true);

        markPasswordChanged();

        expect(get(mustChangePassword)).toBe(false);
        // Field lain tetap
        expect(get(user)?.nip).toBe('admin');
        expect(get(user)?.role).toBe('admin');
    });

    it('markPasswordChanged: harus no-op jika user null', () => {
        clear();
        expect(get(user)).toBeNull();

        // Tidak boleh throw
        expect(() => markPasswordChanged()).not.toThrow();
        expect(get(user)).toBeNull();
    });

    it('markPasswordChanged: idempotent (panggil 2x)', () => {
        setUser(dummyUserMustChangePassword);

        markPasswordChanged();
        markPasswordChanged();

        expect(get(mustChangePassword)).toBe(false);
    });

    // =========================================
    // 5. MULTIPLE SET USER
    // =========================================
    it('setUser berkali-kali: harus overwrite state sebelumnya', () => {
        const user2 = {
            id: 2,
            pegawai_id: 2,
            nip: 'user2',
            nama: 'User 2',
            role: 'pegawai' as const,
            is_active: true,
            must_change_password: false
        };

        setUser(dummyUser);
        setUser(user2);

        expect(get(user)).toEqual(user2);
        expect(get(isAuthenticated)).toBe(true);
    });

    // =========================================
    // 6. SUBSCRIBE REACTIVITY
    // =========================================
    it('subscribe: harus ter-trigger saat setUser', () => {
        const states: any[] = [];
        const unsubscribe = authStore.subscribe((s) => states.push(s));

        setUser(dummyUser);

        // Minimal: initial state + state setelah setUser
        expect(states.length).toBeGreaterThanOrEqual(2);
        expect(states[states.length - 1].user).toEqual(dummyUser);
        expect(states[states.length - 1].isRestored).toBe(true);

        unsubscribe();
    });

    it('subscribe: harus ter-trigger saat clear', () => {
        setUser(dummyUser);

        const states: any[] = [];
        const unsubscribe = authStore.subscribe((s) => states.push(s));

        clear();

        expect(states[states.length - 1].user).toBeNull();

        unsubscribe();
    });

    // =========================================
    // 7. DERIVED STORES SYNC
    // =========================================
    it('derived user: harus sinkron dengan authStore', () => {
        setUser(dummyUser);

        let currentUser: any;
        const unsubscribe = user.subscribe((u) => { currentUser = u; });

        expect(currentUser).toEqual(dummyUser);
        unsubscribe();
    });

    it('derived isAuthenticated: harus sinkron dengan authStore', () => {
        setUser(dummyUser);

        let currentAuth: boolean | undefined;
        const unsubscribe = isAuthenticated.subscribe((a) => { currentAuth = a; });

        expect(currentAuth).toBe(true);
        unsubscribe();
    });

    it('derived mustChangePassword: harus sinkron dengan authStore', () => {
        setUser(dummyUserMustChangePassword);

        let current: boolean | undefined;
        const unsubscribe = mustChangePassword.subscribe((m) => { current = m; });

        expect(current).toBe(true);
        unsubscribe();
    });

    it('derived isRestored: harus sinkron dengan authStore', () => {
        let current: boolean | undefined;
        const unsubscribe = isRestored.subscribe((r) => { current = r; });

        expect(current).toBe(true);
        unsubscribe();
    });

    // =========================================
    // 8. STATE TRANSITIONS
    // =========================================
    it('state transition: clear → setUser → clear → setUser lagi', () => {
        // Awal: kosong
        expect(get(isAuthenticated)).toBe(false);

        // setUser
        setUser(dummyUser);
        expect(get(isAuthenticated)).toBe(true);
        expect(get(user)?.nip).toBe('admin');

        // clear
        clear();
        expect(get(isAuthenticated)).toBe(false);
        expect(get(user)).toBeNull();

        // setUser lagi
        const user2 = { ...dummyUser, id: 99, nip: 'user2' };
        setUser(user2);
        expect(get(isAuthenticated)).toBe(true);
        expect(get(user)?.nip).toBe('user2');
    });

    // =========================================
    // 9. EDGE CASES
    // =========================================
    it('setUser: harus bisa handle user dengan field lengkap', () => {
        const fullUser = {
            id: 99,
            pegawai_id: 42,
            nip: '199001012015011001',
            nama: 'Budi Santoso',
            role: 'pimpinan' as const,
            is_active: true,
            must_change_password: true
        };

        setUser(fullUser);

        expect(get(user)).toEqual(fullUser);
        expect(get(user)?.role).toBe('pimpinan');
        expect(get(mustChangePassword)).toBe(true);
    });

    it('clear: bisa dipanggil tanpa setUser sebelumnya (idempotent)', () => {
        expect(() => clear()).not.toThrow();
        expect(get(isAuthenticated)).toBe(false);

        // Clear lagi — tetap aman
        expect(() => clear()).not.toThrow();
        expect(get(isAuthenticated)).toBe(false);
    });

    it('setUser: dengan user harus_change_password=true → mustChangePassword true', () => {
        setUser(dummyUserMustChangePassword);
        expect(get(mustChangePassword)).toBe(true);
    });

    it('setUser: dengan user must_change_password=false → mustChangePassword false', () => {
        setUser(dummyUser);
        expect(get(mustChangePassword)).toBe(false);
    });
});