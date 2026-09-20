import { test, expect } from '@playwright/test';

// Catatan: Pastikan aplikasi frontend berjalan (npm run dev / preview) di localhost:5173 
// sebelum menjalankan Playwright.

test.describe('E2E: Master Satuan Kerja', () => {

    test.beforeEach(async ({ page }) => {
        // [Compatibility & Setup] Kunjungi halaman target sebelum setiap tes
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
        // [MOCKING JARINGAN]: Kita cegat request POST ke backend agar tidak masuk ke DB beneran
        await page.route('**/satker', async (route) => {
            if (route.request().method() === 'POST') {
                // Simulasikan balasan sukses dari Golang
                await route.fulfill({
                    status: 201,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 201,
                        message: 'Berhasil dibuat',
                        data: { id: 99, nama_satuan_kerja: 'Bidang E2E Testing' }
                    })
                });
            } else {
                await route.fallback();
            }
        });

        // 1. Klik Tambah
        await page.getByRole('button', { name: /Tambah Satker/i }).click();
        
        // 2. Isi Form
        await page.getByPlaceholder('Contoh: Bidang Pengelolaan Sampah').fill('Bidang E2E Testing');
        
        // 3. Pastikan tombol sekarang bisa diklik (Enable)
        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        
        // 4. Klik Simpan
        await btnSimpan.click();

        // 5. Pastikan modal tertutup (teks judul hilang dari layar)
        await expect(page.getByRole('heading', { name: 'Tambah Satuan Kerja' })).toBeHidden();
        
        // 6. Pastikan data baru muncul di tabel UI
        await expect(page.getByRole('cell', { name: 'Bidang E2E Testing' })).toBeVisible();
    });

    // ---------------------------------------------------------
    // 3. ERROR HANDLING (Level UI)
    // ---------------------------------------------------------
    test('Aplikasi harus menampilkan pesan error merah jika backend menolak data (Negative Path)', async ({ page }) => {
        // [MOCKING JARINGAN]: Simulasikan Golang melempar HTTP 400 Bad Request (Data Duplikat)
        await page.route('**/satker', async (route) => {
            if (route.request().method() === 'POST') {
                await route.fulfill({
                    status: 400,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 400,
                        message: 'Nama Satuan Kerja sudah terdaftar!',
                        data: null
                    })
                });
            } else {
                await route.fallback();
            }
        });

        await page.getByRole('button', { name: /Tambah Satker/i }).click();
        await page.getByPlaceholder('Contoh: Bidang Pengelolaan Sampah').fill('Bidang Keuangan');
        
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // [Error Handling UI]: Pastikan teks error dari backend dirender berwarna merah di bawah input
        const errorText = page.getByText('Nama Satuan Kerja sudah terdaftar!');
        await expect(errorText).toBeVisible();
        
        // Memastikan warna merah diaplikasikan (class text-red-500)
        await expect(errorText).toHaveClass(/text-red-500/);
        
        // Memastikan modal TETAP TERBUKA (tidak tertutup jika gagal)
        await expect(page.getByRole('heading', { name: 'Tambah Satuan Kerja' })).toBeVisible();
    });

// ---------------------------------------------------------
    // 4. HAPPY PATH (Integrasi Komponen ConfirmDialog & Tabel)
    // ---------------------------------------------------------
    test('Alur hapus data dengan pembatalan dan konfirmasi akhir', async ({ page }) => {
        // [KUNCI PERBAIKAN]: Mock data awal agar tabel tidak kosong saat halaman dimuat
        await page.route('**/satker', async (route) => {
            if (route.request().method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 200,
                        message: 'Sukses',
                        data: [{ id: 1, nama_satuan_kerja: 'Bidang Contoh untuk Dihapus' }]
                    })
                });
            } else {
                await route.fallback();
            }
        });

        // Refresh halaman agar data tiruan (mock) di atas dimuat oleh `+page.ts`
        await page.reload();

        // Sekarang tombol Hapus pasti ada di layar!
        const btnHapusPertama = page.getByRole('button', { name: /Hapus/i }).first();
        await btnHapusPertama.click();

        // [Dialog Terbuka]
        await expect(page.getByText('Hapus Satuan Kerja')).toBeVisible();

        // [Simulasi Batal]: User klik batal
        await page.getByRole('button', { name: 'Batal' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        // [Simulasi Hapus Beneran]
        await page.route('**/satker/*', async (route) => {
            if (route.request().method() === 'DELETE') {
                await route.fulfill({ status: 200, body: JSON.stringify({ status: 200, data: null }) });
            } else {
                await route.fallback();
            }
        });

        await btnHapusPertama.click(); 
        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click(); 

        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();
    });
});