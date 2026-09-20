import { test, expect } from '@playwright/test';

// Catatan: Menggunakan SvelteKit Mock API server-side (+server.ts), 
// sehingga tidak memerlukan page.route() intersep manual di sini.

test.describe('E2E: Master Satuan Kerja', () => {

    test.beforeEach(async ({ page }) => {
        // Kunjungi halaman target sebelum setiap tes
        await page.goto('/satuan-kerja');
    });

    // ---------------------------------------------------------
    // 1. USABILITY & ACCESSIBILITY (a11y)
    // ---------------------------------------------------------
    test('Tombol simpan harus disable jika form kosong (Usability)', async ({ page }) => {
        // Buka modal
        await page.getByRole('button', { name: /Tambah Satker/i }).click();
        
        // Pastikan modal terbuka dengan mengecek judul
        await expect(page.getByRole('heading', { name: 'Tambah Satuan Kerja' })).toBeVisible();

        // Cari tombol simpan
        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });

        // [Negative Path UI] Karena input masih kosong, tombol harusnya disable
        await expect(btnSimpan).toBeDisabled();

        // Ketik sesuatu yang hanya spasi (menguji validasi .trim())
        await page.getByPlaceholder('Contoh: Bidang Pengelolaan Sampah').fill('   ');
        await expect(btnSimpan).toBeDisabled();
    });

    // ---------------------------------------------------------
    // 2. HAPPY PATH (Level Alur Pengguna: Tambah Data)
    // ---------------------------------------------------------
    test('User bisa menambah Satuan Kerja baru (Happy Path)', async ({ page }) => {
        // 1. Klik Tambah
        await page.getByRole('button', { name: /Tambah Satker/i }).click();
        
        // 2. Isi Form
        await page.getByPlaceholder('Contoh: Bidang Pengelolaan Sampah').fill('Bidang E2E Testing');
        
        // 3. Pastikan tombol sekarang bisa diklik (Enable)
        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        
        // 4. Klik Simpan (Data akan diproses oleh Mock Server +server.ts)
        await btnSimpan.click();

        // 5. Pastikan modal tertutup (teks judul hilang dari layar)
        await expect(page.getByRole('heading', { name: 'Tambah Satuan Kerja' })).toBeHidden();
        
        // 6. Pastikan data baru muncul di tabel UI
        await expect(page.getByRole('cell', { name: 'Bidang E2E Testing' })).toBeVisible();
    });

    // ---------------------------------------------------------
    // 3. ERROR HANDLING (Level UI - Validasi Form Kosong/Spasi)
    // ---------------------------------------------------------
    test('Aplikasi harus menangani validasi input dengan benar', async ({ page }) => {
        await page.getByRole('button', { name: /Tambah Satker/i }).click();
        
        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeDisabled();

        // Memastikan modal TETAP TERBUKA jika tombol disable
        await expect(page.getByRole('heading', { name: 'Tambah Satuan Kerja' })).toBeVisible();
    });

    // ---------------------------------------------------------
    // 4. HAPPY PATH (Integrasi Komponen ConfirmDialog & Tabel)
    // ---------------------------------------------------------
    test('Alur hapus data dengan pembatalan dan konfirmasi akhir', async ({ page }) => {
        // Tabel sudah terisi otomatis dari Mock Server (GET /satker)
        const btnHapusPertama = page.getByRole('button', { name: /Hapus/i }).first();
        
        // Pastikan tombol hapus ada
        await expect(btnHapusPertama).toBeVisible();
        await btnHapusPertama.click();

        // [Dialog Terbuka]
        await expect(page.getByText('Hapus Satuan Kerja')).toBeVisible();

        // [Simulasi Batal]: User klik batal
        await page.getByRole('button', { name: 'Batal' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        // [Simulasi Hapus Beneran]
        await btnHapusPertama.click(); 
        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click(); 

        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();
    });
});