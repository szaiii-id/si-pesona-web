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
    // 4. DISABLED MENU ITEMS
    // =========================================
    it('harus render 4 badge "Soon" untuk menu disabled', () => {
        render(Sidebar);

        const soonBadges = screen.getAllByText('Soon');
        expect(soonBadges.length).toBe(4);
    });

    it('menu "Pegawai" disabled — TIDAK boleh jadi link', () => {
        render(Sidebar);

        const pegawaiLink = screen.queryByRole('link', { name: /^Pegawai$/i });
        expect(pegawaiLink).not.toBeInTheDocument();
    });

    it('menu "Pengguna" disabled — TIDAK boleh jadi link', () => {
        render(Sidebar);

        const penggunaLink = screen.queryByRole('link', { name: /^Pengguna$/i });
        expect(penggunaLink).not.toBeInTheDocument();
    });

    it('teks menu disabled tetap terlihat (Pegawai, Riwayat Golongan, Riwayat Jabatan, Pengguna)', () => {
        render(Sidebar);

        expect(screen.getByText('Pegawai')).toBeInTheDocument();
        expect(screen.getByText('Riwayat Golongan')).toBeInTheDocument();
        expect(screen.getByText('Riwayat Jabatan')).toBeInTheDocument();
        expect(screen.getByText('Pengguna')).toBeInTheDocument();
    });

    // =========================================
    // 5. ACTIVE STATE
    // =========================================
    it('harus tandai menu "Satuan Kerja" aktif saat pathname cocok', () => {
        mockPathname = '/satuan-kerja';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /Satuan Kerja/i });
        expect(activeLink.className).toContain('text-blue-700');
        expect(activeLink.className).toContain('bg-gradient-to-r');
    });

    it('harus tandai menu aktif untuk sub-path (startsWith)', () => {
        mockPathname = '/master-golongan/123';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Golongan$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('menu non-aktif TIDAK punya class aktif', () => {
        mockPathname = '/dashboard';
        render(Sidebar);

        const nonActiveLink = screen.getByRole('link', { name: /Satuan Kerja/i });
        expect(nonActiveLink.className).not.toContain('text-blue-700');
    });

    // =========================================
    // 6. FOOTER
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
    // 7. ICON SVG
    // =========================================
    it('harus render icon SVG untuk setiap menu + logo', () => {
        const { container } = render(Sidebar);

        const svgs = container.querySelectorAll('svg');
        // Minimal: 1 logo + 10 menu icon
        expect(svgs.length).toBeGreaterThanOrEqual(10);
    });
});