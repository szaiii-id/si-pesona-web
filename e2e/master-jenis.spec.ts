import { test, expect } from '@playwright/test';

// Catatan: Menggunakan SvelteKit Mock API server-side (+server.ts), 
// sehingga tidak memerlukan page.route() intersep manual di sini.

test.describe('E2E: Master Jenis', () => {

    test.beforeEach(async ({ page }) => {
        // Kunjungi halaman target sebelum setiap tes
        // Catatan: Menggunakan route /master-jenis sesuai dengan struktur folder UI kita
        await page.goto('/master-jenis');
        await page.waitForLoadState('networkidle');
    });

    // ---------------------------------------------------------
    // 1. USABILITY & ACCESSIBILITY (a11y)
    // ---------------------------------------------------------
    test('Tombol simpan harus disable jika form kosong (Usability)', async ({ page }) => {
        // Buka modal
        await page.getByRole('button', { name: /Tambah Jenis/i }).click();
        
        // Pastikan modal terbuka dengan mengecek judul
        await expect(page.getByRole('heading', { name: 'Tambah Jenis' })).toBeVisible();

        // Cari tombol simpan
        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });

        // [Negative Path UI] Karena input masih kosong, tombol harusnya disable
        await expect(btnSimpan).toBeDisabled();

        // Ketik sesuatu yang hanya spasi (menguji validasi .trim())
        await page.getByPlaceholder('Contoh: Struktural').fill('   ');
        await expect(btnSimpan).toBeDisabled();
    });

    // ---------------------------------------------------------
    // 2. HAPPY PATH (Level Alur Pengguna: Tambah Data)
    // ---------------------------------------------------------
    test('User bisa menambah Jenis baru (Happy Path)', async ({ page }) => {
        const uniqueName = `Jenis E2E ${Date.now()}`;

        await page.getByRole('button', { name: /Tambah Jenis/i }).click();
        await page.getByPlaceholder('Contoh: Struktural').fill(uniqueName);
        
        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        await btnSimpan.click();

        await expect(page.getByRole('heading', { name: 'Tambah Jenis' })).toBeHidden();
        
        // Gunakan .first() atau pastikan mencari berdasarkan teks unik
        await expect(page.getByRole('cell', { name: uniqueName }).first()).toBeVisible();
    });

    // ---------------------------------------------------------
    // 3. ERROR HANDLING (Level UI - Validasi Form Kosong/Spasi)
    // ---------------------------------------------------------
    test('Aplikasi harus menangani validasi input dengan benar', async ({ page }) => {
        await page.getByRole('button', { name: /Tambah Jenis/i }).click();
        
        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeDisabled();

        // Memastikan modal TETAP TERBUKA jika tombol disable
        await expect(page.getByRole('heading', { name: 'Tambah Jenis' })).toBeVisible();
    });

    // ---------------------------------------------------------
    // 4. HAPPY PATH (Integrasi Komponen ConfirmDialog & Tabel)
    // ---------------------------------------------------------
    test('Alur hapus data dengan pembatalan dan konfirmasi akhir', async ({ page }) => {
        // Tabel sudah terisi otomatis dari Mock Server (GET /jenis)
        const btnHapusPertama = page.getByRole('button', { name: /Hapus/i }).first();
        
        // Pastikan tombol hapus ada
        await expect(btnHapusPertama).toBeVisible();
        await btnHapusPertama.click();

        // [Dialog Terbuka]
        await expect(page.getByText('Hapus Jenis')).toBeVisible();

        // [Simulasi Batal]: User klik batal
        await page.getByRole('button', { name: 'Batal' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        // [Simulasi Hapus Beneran]
        await btnHapusPertama.click(); 
        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click(); 

        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();
    });
});