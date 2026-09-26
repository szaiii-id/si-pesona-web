import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { get } from 'svelte/store';
import Topbar from './Topbar.svelte';

// ==========================================
// MOCK $app/stores — $page
// ==========================================
let mockPathname = '/dashboard';

vi.mock('$app/stores', () => ({
    page: {
        subscribe: (fn: any) => {
            fn({ url: { pathname: mockPathname } });
            return () => {};
        }
    }
}));

// ==========================================
// MOCK $app/navigation — goto
// ==========================================
const mockGoto = vi.fn();
vi.mock('$app/navigation', () => ({
    goto: (...args: any[]) => mockGoto(...args)
}));

// ==========================================
// MOCK authService — logout
// ==========================================
vi.mock('$lib/services/authService', () => ({
    authService: {
        logout: vi.fn().mockResolvedValue(undefined)
    }
}));

// ==========================================
// MOCK confirmDialog
// ==========================================
const mockShow = vi.fn();
vi.mock('$lib/stores/confirm.svelte', () => ({
    confirmDialog: {
        show: (...args: any[]) => mockShow(...args)
    }
}));

// ==========================================
// IMPORT authStore SETELAH mock
// ==========================================
import { authStore, setUser, clear } from '$lib/stores/authStore';

// User dummy — sekarang pakai `nama`
const dummyUser = {
    id: 1,
    pegawai_id: 1,
    nip: '199001012015011001',
    nama: 'Budi Santoso',
    role: 'admin',
    is_active: true,
    must_change_password: false
};

describe('Topbar Component', () => {
    beforeEach(() => {
        cleanup();
        vi.clearAllMocks();
        mockPathname = '/dashboard';
        mockShow.mockResolvedValue(false); // default: user klik "Batal"
        clear(); // reset auth store (dulu logout)
    });

    afterEach(() => {
        cleanup();
    });

    // =========================================
    // 1. PAGE TITLE
    // =========================================
    it('harus render page title "Dashboard" untuk pathname /dashboard', () => {
        mockPathname = '/dashboard';
        render(Topbar);
        expect(screen.getByText('Dashboard')).toBeInTheDocument();
    });

    it('harus render page title "Status Pegawai" untuk pathname /master-status-pegawai', () => {
        mockPathname = '/master-status-pegawai';
        render(Topbar);
        expect(screen.getByText('Status Pegawai')).toBeInTheDocument();
    });

    it('harus render page title "Golongan" untuk pathname /master-golongan', () => {
        mockPathname = '/master-golongan';
        render(Topbar);
        expect(screen.getByText('Golongan')).toBeInTheDocument();
    });

    it('harus render "SI-PESONA" sebagai fallback untuk pathname tidak dikenal', () => {
        mockPathname = '/unknown-page';
        render(Topbar);
        expect(screen.getByText('SI-PESONA')).toBeInTheDocument();
    });

    // =========================================
    // 2. USER INFO — sekarang pakai `nama`
    // =========================================
    it('harus render nama user setelah login', () => {
        setUser(dummyUser);
        render(Topbar);
        expect(screen.getByText('Budi Santoso')).toBeInTheDocument();
    });

    it('harus render role user setelah login', () => {
        setUser(dummyUser);
        render(Topbar);
        expect(screen.getByText('admin')).toBeInTheDocument();
    });

    it('harus render "User" sebagai fallback jika belum login', () => {
        render(Topbar);
        expect(screen.getByText('User')).toBeInTheDocument();
    });

    it('harus render initial huruf pertama dari nama di avatar', () => {
        setUser(dummyUser); // nama: "Budi Santoso"
        const { container } = render(Topbar);

        const avatar = container.querySelector('.rounded-full.bg-gradient-to-br');
        expect(avatar?.textContent).toContain('B');
    });

    it('harus render initial "B" untuk user dengan nama "Budi"', () => {
        setUser({
            id: 2,
            pegawai_id: 2,
            nip: '1234567890',
            nama: 'Budi',
            role: 'pegawai',
            is_active: true,
            must_change_password: false
        });
        const { container } = render(Topbar);

        const avatar = container.querySelector('.rounded-full.bg-gradient-to-br');
        expect(avatar?.textContent).toContain('B');
    });

    it('harus render "?" di avatar jika belum login', () => {
        const { container } = render(Topbar);

        const avatar = container.querySelector('.rounded-full.bg-gradient-to-br');
        expect(avatar?.textContent).toContain('?');
    });

    // =========================================
    // 3. TOMBOL KELUAR
    // =========================================
    it('harus render tombol "Keluar"', () => {
        render(Topbar);
        expect(screen.getByRole('button', { name: /Keluar/i })).toBeInTheDocument();
    });

    // =========================================
    // 4. LOGOUT — INTERAKSI
    // =========================================
    it('logout: klik Keluar → buka dialog konfirmasi', async () => {
        const user = userEvent.setup();
        setUser(dummyUser);
        mockShow.mockResolvedValue(false);

        render(Topbar);
        await user.click(screen.getByRole('button', { name: /Keluar/i }));

        expect(mockShow).toHaveBeenCalledTimes(1);
        expect(mockShow).toHaveBeenCalledWith(
            'Keluar dari Aplikasi',
            expect.stringContaining('Apakah Anda yakin')
        );
    });

    it('logout: konfirmasi "Ya" → clear store & redirect ke /login', async () => {
        const user = userEvent.setup();
        setUser(dummyUser);
        mockShow.mockResolvedValue(true);

        render(Topbar);
        await user.click(screen.getByRole('button', { name: /Keluar/i }));

        // Store direset
        expect(get(authStore).user).toBeNull();

        // Redirect
        expect(mockGoto).toHaveBeenCalledWith('/login');
    });

    it('logout: konfirmasi "Batal" → tidak logout, tidak redirect', async () => {
        const user = userEvent.setup();
        setUser(dummyUser);
        mockShow.mockResolvedValue(false);

        render(Topbar);
        await user.click(screen.getByRole('button', { name: /Keluar/i }));

        // Store tetap login
        expect(get(authStore).user).toEqual(dummyUser);

        // Tidak redirect
        expect(mockGoto).not.toHaveBeenCalled();
    });

    it('logout: confirmDialog.show dipanggil tepat 1 kali', async () => {
        const user = userEvent.setup();
        mockShow.mockResolvedValue(false);

        render(Topbar);
        await user.click(screen.getByRole('button', { name: /Keluar/i }));

        expect(mockShow).toHaveBeenCalledOnce();
    });

    // =========================================
    // 5. STRUKTUR VISUAL
    // =========================================
    it('harus render indicator dot berkedip (animate-ping)', () => {
        const { container } = render(Topbar);

        const pingDot = container.querySelector('.animate-ping');
        expect(pingDot).toBeInTheDocument();
    });

    it('harus render 2 divider pemisah', () => {
        const { container } = render(Topbar);

        const dividers = container.querySelectorAll('.bg-gray-200.h-7');
        expect(dividers.length).toBe(2);
    });
});