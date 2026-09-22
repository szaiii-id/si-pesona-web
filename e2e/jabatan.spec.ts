import { test, expect, type Page } from '@playwright/test';
import { ensureE2EAdmin, loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const INPUT_NAMA_PLACEHOLDER = 'Contoh: Kepala Bagian Umum';
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN INTERAKTIF
// ==========================================
async function waitForInteractivePage(page: Page) {
    // Tunggu heading utama
    await expect(
        page.getByRole('heading', { name: /Master Jabatan/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    // Tunggu tombol "Tambah Jabatan" visible
    const btnTambah = page.getByRole('button', { name: /Tambah Jabatan/i });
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
    const btnTambah = page.getByRole('button', { name: /Tambah Jabatan/i });
    const headingModal = page.getByRole('heading', {
        name: 'Tambah Jabatan',
    });

    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        if (await headingModal.isVisible().catch(() => false)) return;

        await btnTambah.click({ force: true }).catch(() => {});
        await page.waitForTimeout(500);

        if (await headingModal.isVisible().catch(() => false)) return;
        await page.waitForTimeout(1000);
    }

    throw new Error(
        `Modal "Tambah Jabatan" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`
    );
}

// ==========================================
// HELPER — ISI FORM JABATAN (input + 2 dropdown)
// ==========================================
async function fillFormJabatan(
    page: Page,
    nama: string,
    opsiJenisIndex = 1,
    opsiEselonIndex = 1
) {
    // 1. Isi input nama jabatan
    await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(nama);

    // 2. Pilih dropdown Jenis (opsi ke-N selain placeholder)
    const selectJenis = page.locator('select').first();
    const optionsJenis = await selectJenis.locator('option').all();
    if (optionsJenis.length > opsiJenisIndex) {
        await selectJenis.selectOption({ index: opsiJenisIndex });
    }

    // 3. Pilih dropdown Eselon (opsi ke-N selain placeholder)
    const selectEselon = page.locator('select').nth(1);
    const optionsEselon = await selectEselon.locator('option').all();
    if (optionsEselon.length > opsiEselonIndex) {
        await selectEselon.selectOption({ index: opsiEselonIndex });
    }
}

// ==========================================
// HELPER — CLEANUP DATA [E2E]
// ==========================================
async function cleanupE2EData(page: Page) {
    try {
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
test.describe('E2E: Master Jabatan', () => {

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        await ensureE2EAdmin(page);
        await ctx.close();
    });

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);
        await page.goto('/master-jabatan', { waitUntil: 'domcontentloaded' });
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

        // Isi nama saja, tapi dropdown Jenis/Eselon belum dipilih → tetap disable
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill('   ');
        await expect(btnSimpan).toBeDisabled();
    });

    test('Tombol simpan harus tetap disable jika hanya nama yang diisi (Usability)', async ({ page }) => {
        await openTambahModal(page);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });

        // Isi nama saja
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill('[E2E] Cek Validasi');
        await expect(btnSimpan).toBeDisabled();

        // Isi jenis saja (eselon belum)
        const selectJenis = page.locator('select').first();
        await selectJenis.selectOption({ index: 1 });
        await expect(btnSimpan).toBeDisabled();

        // Isi eselon juga → baru enable
        const selectEselon = page.locator('select').nth(1);
        await selectEselon.selectOption({ index: 1 });
        await expect(btnSimpan).toBeEnabled();
    });

    // =========================================
    // 2. HAPPY PATH — Tambah
    // =========================================
    test('User bisa menambah Jabatan baru (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Jabatan ${Date.now()}`;

        await openTambahModal(page);
        await fillFormJabatan(page, uniqueName);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        await btnSimpan.click();

        // Pastikan modal hilang sebelum lanjut
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('heading', { name: 'Tambah Jabatan' })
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
            page.getByRole('heading', { name: 'Tambah Jabatan' })
        ).toBeVisible();
    });

    // =========================================
    // 4. ERROR HANDLING — Error duplikat backend (UNIQUE constraint)
    // =========================================
    test('UI harus menampilkan error duplikat dari backend (Error Handling)', async ({
        page,
    }) => {
        const duplicateName = `[E2E] Duplikat ${Date.now()}`;

        // 1. Buat data pertama (kombinasi nama+jenis+eselon tertentu)
        await openTambahModal(page);
        await fillFormJabatan(page, duplicateName, 1, 1);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('heading', { name: 'Tambah Jabatan' })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: duplicateName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // 2. Coba buat lagi dengan kombinasi sama (nama + jenis + eselon)
        await openTambahModal(page);
        await fillFormJabatan(page, duplicateName, 1, 1);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // 3. Error muncul di bawah input form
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
        await fillFormJabatan(page, testName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // Pastikan modal tertutup dan overlay animasi hilang
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: testName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cari tombol Hapus
        const row = page.locator('tr').filter({ hasText: testName });
        const btnHapus = row.getByRole('button', { name: /Hapus/i });
        await expect(btnHapus).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Batal
        await btnHapus.click();
        await expect(page.getByText('Hapus Jabatan')).toBeVisible({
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
    test('User bisa mengedit Jabatan (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Edit ${Date.now()}`;

        await openTambahModal(page);
        await fillFormJabatan(page, uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // Pastikan modal tertutup
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: uniqueName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Klik Edit
        const row = page.locator('tr').filter({ hasText: uniqueName });
        const btnEdit = row.getByRole('button', { name: 'Edit' });
        await btnEdit.click();

        await expect(
            page.getByRole('heading', { name: 'Edit Jabatan' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Ubah hanya nama (jenis & eselon tetap dari data awal)
        await page
            .getByPlaceholder(INPUT_NAMA_PLACEHOLDER)
            .fill(uniqueName + ' Updated');
        await page.getByRole('button', { name: 'Simpan Data' }).click();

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
            page.getByRole('heading', { name: 'Tambah Jabatan' })
        ).toBeHidden({ timeout: TIMEOUT_SHORT });
    });
});