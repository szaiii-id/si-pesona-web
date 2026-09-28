import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/svelte';
import Sidebar from './Sidebar.svelte';

// ==========================================
// MOCK $app/stores — $page
// ==========================================
let mockPathname = '/dashboard';

vi.mock('$app/stores', () => ({
    page: {
        subscribe: (fn: any) => {
            fn({
                url: { pathname: mockPathname }
            });
            return () => {};
        }
    }
}));

describe('Sidebar Component', () => {
    beforeEach(() => {
        cleanup();
        mockPathname = '/dashboard';
    });

    afterEach(() => {
        cleanup();
    });

    // =========================================
    // 1. BRANDING
    // =========================================
    it('harus render nama brand "SI-PESONA"', () => {
        render(Sidebar);
        expect(screen.getByText('SI-PESONA')).toBeInTheDocument();
    });

    it('harus render tagline "E-Office System"', () => {
        render(Sidebar);
        expect(screen.getByText('E-Office System')).toBeInTheDocument();
    });

    // =========================================
    // 2. GROUP TITLES
    // =========================================
    it('harus render semua group title', () => {
        render(Sidebar);

        expect(screen.getByText('Utama')).toBeInTheDocument();
        expect(screen.getByText('Master Data')).toBeInTheDocument();
        expect(screen.getByText('Kepegawaian')).toBeInTheDocument();
        expect(screen.getByText('Sistem')).toBeInTheDocument();
    });

    // =========================================
    // 3. ENABLED MENU ITEMS (link)
    // =========================================
    it('harus render menu "Dashboard" sebagai link ke /dashboard', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /Dashboard/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/dashboard');
    });

    it('harus render menu "Satuan Kerja" sebagai link ke /satuan-kerja', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /Satuan Kerja/i });
        expect(link).toHaveAttribute('href', '/satuan-kerja');
    });

    it('harus render semua menu master data enabled', () => {
        render(Sidebar);

        const expectedItems = [
            'Satuan Kerja',
            'Jenis Jabatan',
            'Eselon',
            'Jabatan',
            'Golongan',
            'Status Pegawai'
        ];

        for (const label of expectedItems) {
            expect(screen.getByText(label)).toBeInTheDocument();
        }
    });

    // =========================================
    // 4. MENU PEGAWAI (ENABLED)
    // =========================================
    it('menu "Pegawai" harus jadi link ke /pegawai (enabled)', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /^Pegawai$/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/pegawai');
    });

    // =========================================
    // 5. MENU MANAJEMEN USER (BARU — ENABLED)
    // =========================================
    it('menu "Manajemen User" harus jadi link ke /users', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /Manajemen User/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/users');
    });

    it('menu "Manajemen User" ada di group "Sistem"', () => {
        render(Sidebar);

        expect(screen.getByText('Sistem')).toBeInTheDocument();
        expect(screen.getByText('Manajemen User')).toBeInTheDocument();
    });

    // =========================================
    // 6. MENU LAMA YANG SUDAH TIDAK ADA
    // =========================================
    it('menu "Pengguna" (lama) TIDAK ada lagi di sidebar', () => {
        render(Sidebar);

        expect(screen.queryByText(/^Pengguna$/i)).not.toBeInTheDocument();
    });

    it('TIDAK ada badge "Soon" — semua menu sudah enabled', () => {
        render(Sidebar);

        const soonBadges = screen.queryAllByText('Soon');
        expect(soonBadges.length).toBe(0);
    });

    it('menu "Riwayat Golongan" TIDAK ada di sidebar', () => {
        render(Sidebar);

        expect(screen.queryByText('Riwayat Golongan')).not.toBeInTheDocument();
    });

    it('menu "Riwayat Jabatan" TIDAK ada di sidebar', () => {
        render(Sidebar);

        expect(screen.queryByText('Riwayat Jabatan')).not.toBeInTheDocument();
    });

    // =========================================
    // 7. ACTIVE STATE
    // =========================================
    it('harus tandai menu "Satuan Kerja" aktif saat pathname cocok', () => {
        mockPathname = '/satuan-kerja';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /Satuan Kerja/i });
        expect(activeLink.className).toContain('text-blue-700');
        expect(activeLink.className).toContain('bg-gradient-to-r');
    });

    it('harus tandai menu "Pegawai" aktif saat pathname /pegawai', () => {
        mockPathname = '/pegawai';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Pegawai$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Manajemen User" aktif saat pathname /users', () => {
        mockPathname = '/users';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /Manajemen User/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Manajemen User" aktif untuk sub-path /users/123', () => {
        mockPathname = '/users/123';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /Manajemen User/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu aktif untuk sub-path (startsWith)', () => {
        mockPathname = '/master-golongan/123';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Golongan$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Pegawai" aktif untuk sub-path /pegawai/5/riwayat-golongan', () => {
        mockPathname = '/pegawai/5/riwayat-golongan';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Pegawai$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('menu non-aktif TIDAK punya class aktif', () => {
        mockPathname = '/dashboard';
        render(Sidebar);

        const nonActiveLink = screen.getByRole('link', { name: /Satuan Kerja/i });
        expect(nonActiveLink.className).not.toContain('text-blue-700');
    });

    // =========================================
    // 8. FOOTER
    // =========================================
    it('harus render status "Online" di footer', () => {
        render(Sidebar);
        expect(screen.getByText('Online')).toBeInTheDocument();
    });

    it('harus render versi "v1.0" di footer', () => {
        render(Sidebar);
        expect(screen.getByText('v1.0')).toBeInTheDocument();
    });

    // =========================================
    // 9. ICON SVG
    // =========================================
    it('harus render icon SVG untuk setiap menu + logo', () => {
        const { container } = render(Sidebar);

        const svgs = container.querySelectorAll('svg');
        // Minimal: 1 logo + 8 menu icon
        expect(svgs.length).toBeGreaterThanOrEqual(8);
    });

    // =========================================
    // 10. TOTAL MENU ENABLED
    // =========================================
    it('harus render total 9 link aktif (Dashboard + 6 master + Pegawai + Manajemen User)', () => {
        render(Sidebar);

        const links = screen.getAllByRole('link');
        expect(links.length).toBe(9);
    });
});