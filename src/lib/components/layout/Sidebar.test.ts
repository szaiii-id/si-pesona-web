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
        subscribe: (fn: (value: { url: { pathname: string } }) => void) => {
            fn({
                url: { pathname: mockPathname },
            });
            return () => {};
        },
    },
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
    it('harus render semua 5 group title', () => {
        render(Sidebar);

        expect(screen.getByText('Utama')).toBeInTheDocument();
        expect(screen.getByText('Master Data')).toBeInTheDocument();
        expect(screen.getByText('Kepegawaian')).toBeInTheDocument();
        expect(screen.getByText('Cuti')).toBeInTheDocument();
        expect(screen.getByText('Sistem')).toBeInTheDocument();
    });

    // =========================================
    // 3. ENABLED MENU ITEMS
    // =========================================
    it('harus render menu "Dashboard" sebagai link ke /dashboard', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /^Dashboard$/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/dashboard');
    });

    it('harus render menu "Satuan Kerja" sebagai link ke /satuan-kerja', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /^Satuan Kerja$/i });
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
            'Status Pegawai',
            'Master Jenis Cuti',
        ];

        for (const label of expectedItems) {
            expect(screen.getByText(label)).toBeInTheDocument();
        }
    });

    // =========================================
    // 4. MENU PEGAWAI
    // =========================================
    it('menu "Pegawai" harus jadi link ke /pegawai (enabled)', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /^Pegawai$/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/pegawai');
    });

    it('menu "Pegawai" ada di group "Kepegawaian"', () => {
        render(Sidebar);

        expect(screen.getByText('Kepegawaian')).toBeInTheDocument();
        expect(screen.getByText('Pegawai')).toBeInTheDocument();
    });

    // =========================================
    // 5. MENU CUTI
    // =========================================
    it('menu "Pengajuan Cuti" harus jadi link ke /cuti', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /^Pengajuan Cuti$/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/cuti');
    });

    it('menu "Kuota Cuti" harus jadi link ke /kuota-cuti', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /^Kuota Cuti$/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/kuota-cuti');
    });

    it('menu Cuti ada di group "Cuti"', () => {
        render(Sidebar);

        expect(screen.getByText('Cuti')).toBeInTheDocument();
        expect(screen.getByText('Pengajuan Cuti')).toBeInTheDocument();
        expect(screen.getByText('Kuota Cuti')).toBeInTheDocument();
    });

    // =========================================
    // 6. MENU MANAJEMEN USER
    // =========================================
    it('menu "Manajemen User" harus jadi link ke /users', () => {
        render(Sidebar);

        const link = screen.getByRole('link', { name: /^Manajemen User$/i });
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', '/users');
    });

    it('menu "Manajemen User" ada di group "Sistem"', () => {
        render(Sidebar);

        expect(screen.getByText('Sistem')).toBeInTheDocument();
        expect(screen.getByText('Manajemen User')).toBeInTheDocument();
    });

    // =========================================
    // 7. MENU YANG SUDAH TIDAK ADA
    // =========================================
    it('menu "Pengguna" (lama) TIDAK ada lagi di sidebar', () => {
        render(Sidebar);

        expect(screen.queryByText(/^Pengguna$/i)).not.toBeInTheDocument();
    });

    it('menu "Riwayat Golongan" TIDAK ada di sidebar', () => {
        render(Sidebar);

        expect(screen.queryByText('Riwayat Golongan')).not.toBeInTheDocument();
    });

    it('menu "Riwayat Jabatan" TIDAK ada di sidebar', () => {
        render(Sidebar);

        expect(screen.queryByText('Riwayat Jabatan')).not.toBeInTheDocument();
    });

    it('TIDAK ada badge "Soon" — semua menu sudah enabled', () => {
        render(Sidebar);

        const soonBadges = screen.queryAllByText('Soon');
        expect(soonBadges.length).toBe(0);
    });

    // =========================================
    // 8. ACTIVE STATE — Master Data
    // =========================================
    it('harus tandai menu "Satuan Kerja" aktif saat pathname cocok', () => {
        mockPathname = '/satuan-kerja';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Satuan Kerja$/i });
        expect(activeLink.className).toContain('text-blue-700');
        expect(activeLink.className).toContain('bg-gradient-to-r');
    });

    it('harus tandai menu "Golongan" aktif saat pathname /master-golongan', () => {
        mockPathname = '/master-golongan';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Golongan$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu aktif untuk sub-path (startsWith)', () => {
        mockPathname = '/master-golongan/123';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Golongan$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Jenis Jabatan" aktif saat pathname /master-jenis', () => {
        mockPathname = '/master-jenis';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Jenis Jabatan$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Master Jenis Cuti" aktif saat pathname /master-jenis-cuti', () => {
        mockPathname = '/master-jenis-cuti';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Master Jenis Cuti$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    // =========================================
    // 9. ACTIVE STATE — Kepegawaian
    // =========================================
    it('harus tandai menu "Pegawai" aktif saat pathname /pegawai', () => {
        mockPathname = '/pegawai';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Pegawai$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Pegawai" aktif untuk sub-path /pegawai/5/riwayat-golongan', () => {
        mockPathname = '/pegawai/5/riwayat-golongan';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Pegawai$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    // =========================================
    // 10. ACTIVE STATE — Cuti
    // =========================================
    it('harus tandai menu "Pengajuan Cuti" aktif saat pathname /cuti', () => {
        mockPathname = '/cuti';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Pengajuan Cuti$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Pengajuan Cuti" aktif untuk sub-path /cuti/123', () => {
        mockPathname = '/cuti/123';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Pengajuan Cuti$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Kuota Cuti" aktif saat pathname /kuota-cuti', () => {
        mockPathname = '/kuota-cuti';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Kuota Cuti$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Kuota Cuti" aktif untuk sub-path /kuota-cuti/1', () => {
        mockPathname = '/kuota-cuti/1';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Kuota Cuti$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    // =========================================
    // 11. ACTIVE STATE — Sistem
    // =========================================
    it('harus tandai menu "Manajemen User" aktif saat pathname /users', () => {
        mockPathname = '/users';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Manajemen User$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    it('harus tandai menu "Manajemen User" aktif untuk sub-path /users/123', () => {
        mockPathname = '/users/123';
        render(Sidebar);

        const activeLink = screen.getByRole('link', { name: /^Manajemen User$/i });
        expect(activeLink.className).toContain('text-blue-700');
    });

    // =========================================
    // 12. NON-ACTIVE STATE
    // =========================================
    it('menu non-aktif TIDAK punya class aktif', () => {
        mockPathname = '/dashboard';
        render(Sidebar);

        const nonActiveLink = screen.getByRole('link', { name: /^Satuan Kerja$/i });
        expect(nonActiveLink.className).not.toContain('text-blue-700');
    });

    it('saat di /pegawai, menu lain tidak aktif', () => {
        mockPathname = '/pegawai';
        render(Sidebar);

        const nonActive = screen.getByRole('link', { name: /^Satuan Kerja$/i });
        expect(nonActive.className).not.toContain('text-blue-700');
    });

    // =========================================
    // 13. FOOTER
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
    // 14. ICON SVG
    // =========================================
    it('harus render icon SVG untuk setiap menu + logo', () => {
        const { container } = render(Sidebar);

        const svgs = container.querySelectorAll('svg');
        // Minimal: 1 logo + 12 menu icon
        expect(svgs.length).toBeGreaterThanOrEqual(13);
    });

    it('setiap link punya icon SVG', () => {
        const { container } = render(Sidebar);

        const links = container.querySelectorAll('a');
        links.forEach((link) => {
            expect(link.querySelector('svg')).toBeInTheDocument();
        });
    });

    // =========================================
    // 15. STRUKTUR
    // =========================================
    it('harus render <aside> sebagai container utama', () => {
        const { container } = render(Sidebar);

        const aside = container.querySelector('aside');
        expect(aside).toBeInTheDocument();
    });

    it('harus render <nav> di dalam sidebar', () => {
        const { container } = render(Sidebar);

        const nav = container.querySelector('nav');
        expect(nav).toBeInTheDocument();
    });

    // =========================================
    // 16. TOTAL LINK AKTIF
    // =========================================
    it('harus render total 12 link aktif', () => {
        render(Sidebar);

        const links = screen.getAllByRole('link');
        expect(links.length).toBe(12);
    });

    it('semua link punya href yang dimulai dengan "/"', () => {
        render(Sidebar);

        const links = screen.getAllByRole('link');
        links.forEach((link) => {
            const href = link.getAttribute('href');
            expect(href).toBeTruthy();
            expect(href).toMatch(/^\//);
        });
    });

    // =========================================
    // 17. INTERAKSI — Cek semua menu dapat di-klik
    // =========================================
    it('semua menu enabled dapat di-klik (pointer-events)', () => {
        render(Sidebar);

        const expectedLinks = [
            { name: /^Dashboard$/i,          href: '/dashboard' },
            { name: /^Satuan Kerja$/i,       href: '/satuan-kerja' },
            { name: /^Jenis Jabatan$/i,      href: '/master-jenis' },
            { name: /^Eselon$/i,             href: '/master-eselon' },
            { name: /^Jabatan$/i,            href: '/master-jabatan' },
            { name: /^Golongan$/i,           href: '/master-golongan' },
            { name: /^Status Pegawai$/i,     href: '/master-status-pegawai' },
            { name: /^Master Jenis Cuti$/i,  href: '/master-jenis-cuti' },
            { name: /^Pegawai$/i,            href: '/pegawai' },
            { name: /^Pengajuan Cuti$/i,     href: '/cuti' },
            { name: /^Kuota Cuti$/i,         href: '/kuota-cuti' },
            { name: /^Manajemen User$/i,     href: '/users' },
        ];

        for (const { name, href } of expectedLinks) {
            const link = screen.getByRole('link', { name });
            expect(link).toHaveAttribute('href', href);
        }
    });
});