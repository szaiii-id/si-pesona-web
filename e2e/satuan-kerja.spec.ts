import { test, expect, type Page } from '@playwright/test';
import { ensureE2EAdmin, loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const INPUT_NAMA_PLACEHOLDER = 'Contoh: Bidang Pengelolaan Sampah';
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN INTERAKTIF
// ==========================================
async function waitForInteractivePage(page: Page) {
    // Tunggu heading utama
    await expect(
        page.getByRole('heading', { name: /Master Satuan Kerja/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    // Tunggu tombol "Tambah Satker" visible
    const btnTambah = page.getByRole('button', { name: /Tambah Satker/i });
    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    // Force hydration: klik body
    await page
        .locator('body')
        .click({ position: { x: 5, y: 5 }, force: true })
        .catch(() => {});

    // Tunggu halaman stabil
    await page.waitForTimeout(500);
}

// ==========================================
// HELPER — BUKA MODAL TAMBAH (POLLING + RETRY)
// ==========================================
async function openTambahModal(page: Page) {
    const MAX_ATTEMPTS = 5;
    const btnTambah = page.getByRole('button', { name: /Tambah Satker/i });
    const headingModal = page.getByRole('heading', {
        name: 'Tambah Satuan Kerja',
    });

    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        // Cek apakah modal sudah terbuka
        if (await headingModal.isVisible().catch(() => false)) {
            return;
        }

        // Coba klik
        await btnTambah.click({ force: true }).catch(() => {});

        // Tunggu modal render
        await page.waitForTimeout(500);

        // Cek lagi
        if (await headingModal.isVisible().catch(() => false)) {
            return;
        }

        // Tunggu sebelum retry
        await page.waitForTimeout(1000);
    }

    throw new Error(
        `Modal "Tambah Satuan Kerja" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`
    );
}

// ==========================================
// HELPER — CLEANUP DATA [E2E]
// ==========================================
async function cleanupE2EData(page: Page) {
    try {
        // Loop hapus baris dengan prefix [E2E]
        for (let i = 0; i < 20; i++) {
            const firstRow = page
                .getByRole('row', { name: /\[E2E\]/i })
                .first();

            if (!(await firstRow.isVisible().catch(() => false))) break;

            const btnHapus = firstRow.getByRole('button', { name: /Hapus/i });
            await btnHapus.click({ force: true }).catch(() => {});

            await page.waitForTimeout(300);

            const btnKonfirmasi = page.getByRole('button', {
                name: 'Ya, Hapus Data',
            });
            if (await btnKonfirmasi.isVisible().catch(() => false)) {
                await btnKonfirmasi.click({ force: true }).catch(() => {});
            }

            await page.waitForTimeout(500);
        }
    } catch {
        // Abaikan — jangan gagalkan test
    }
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Master Satuan Kerja', () => {

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        await ensureE2EAdmin(page);
        await ctx.close();
    });

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);
        await page.goto('/satuan-kerja', { waitUntil: 'domcontentloaded' });
        await waitForInteractivePage(page);
    });

    test.afterEach(async ({ page }) => {
        await cleanupE2EData(page);
    });

    // =========================================
    // 1. USABILITY
    // =========================================
    test('Tombol simpan harus disable jika form kosong (Usability)', async ({ page }) => {
        await openTambahModal(page);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeDisabled();

        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill('   ');
        await expect(btnSimpan).toBeDisabled();
    });

    // =========================================
    // 2. HAPPY PATH — Tambah
    // =========================================
    test('User bisa menambah Satuan Kerja baru (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Bidang ${Date.now()}`;

        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        await btnSimpan.click();

        // Pastikan modal hilang sebelum lanjut
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: uniqueName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 3. ERROR HANDLING — Validasi
    // =========================================
    test('Aplikasi harus menangani validasi input dengan benar', async ({ page }) => {
        await openTambahModal(page);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeDisabled();
        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeVisible();
    });

    // =========================================
    // 4. ERROR HANDLING — Error duplikat backend
    // =========================================
    test('UI harus menampilkan error duplikat dari backend (Error Handling)', async ({
        page,
    }) => {
        const duplicateName = `[E2E] Duplikat ${Date.now()}`;

        // 1. Buat data pertama
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(duplicateName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: duplicateName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // 2. Coba buat lagi dengan nama sama
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(duplicateName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // 3. Error muncul
        const errorLocator = page.locator(
            'p.text-red-500, [data-testid="form-error-message"], .text-red-500'
        );
        await expect(errorLocator.first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    // =========================================
    // 5. HAPPY PATH — Hapus
    // =========================================
    test('Alur hapus data dengan pembatalan dan konfirmasi akhir', async ({ page }) => {
        const testName = `[E2E] Hapus ${Date.now()}`;

        // Buat data
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(testName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // Pastikan modal tertutup dan overlay animasi hilang
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: testName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cari tombol Hapus menggunakan locator tr dan filter hasText
        const row = page.locator('tr').filter({ hasText: testName });
        const btnHapus = row.getByRole('button', { name: /Hapus/i });
        await expect(btnHapus).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Batal
        await btnHapus.click();
        await expect(page.getByText('Hapus Satuan Kerja')).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
        await page.getByRole('button', { name: 'Batal' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        // Konfirmasi
        await btnHapus.click();
        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        // Verifikasi hilang
        await expect(
            page.getByRole('cell', { name: testName })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 6. HAPPY PATH — Edit
    // =========================================
    test('User bisa mengedit Satuan Kerja (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Edit ${Date.now()}`;

        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // Pastikan modal tertutup dan overlay animasi hilang
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: uniqueName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cari tombol Edit menggunakan locator tr dan filter hasText
        const row = page.locator('tr').filter({ hasText: uniqueName });
        const btnEdit = row.getByRole('button', { name: 'Edit' });
        await btnEdit.click();

        await expect(
            page.getByRole('heading', { name: 'Edit Satuan Kerja' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page
            .getByPlaceholder(INPUT_NAMA_PLACEHOLDER)
            .fill(uniqueName + ' Updated');
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // Pastikan modal tertutup kembali
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: uniqueName + ' Updated' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. ACCESSIBILITY — Escape
    // =========================================
    test('Modal bisa ditutup dengan Escape (a11y)', async ({ page }) => {
        await openTambahModal(page);

        await page.keyboard.press('Escape');

        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeHidden({ timeout: TIMEOUT_SHORT });
    });
});