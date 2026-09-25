import { test, expect, type Page } from '@playwright/test';
import { ensureE2EAdmin, loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const INPUT_NAMA_PLACEHOLDER = 'Contoh: Eselon I.a';
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN INTERAKTIF
// ==========================================
async function waitForInteractivePage(page: Page) {
    await expect(
        page.getByRole('heading', { name: /Master Eselon/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    const btnTambah = page.getByRole('button', { name: /Tambah Eselon/i });
    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page
        .locator('body')
        .click({ position: { x: 5, y: 5 }, force: true })
        .catch(() => {});

    await page.waitForTimeout(500);
}

// ==========================================
// HELPER — BUKA MODAL TAMBAH (POLLING + RETRY)
// ==========================================
async function openTambahModal(page: Page) {
    const MAX_ATTEMPTS = 5;
    const btnTambah = page.getByRole('button', { name: /Tambah Eselon/i });
    const headingModal = page.getByRole('heading', {
        name: 'Tambah Eselon',
    });

    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        if (await headingModal.isVisible().catch(() => false)) {
            return;
        }

        await btnTambah.click({ force: true }).catch(() => {});
        await page.waitForTimeout(500);

        if (await headingModal.isVisible().catch(() => false)) {
            return;
        }

        await page.waitForTimeout(1000);
    }

    throw new Error(
        `Modal "Tambah Eselon" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`
    );
}

// ==========================================
// HELPER — ISI TINGKAT (SELECT)
// ==========================================
async function pilihTingkat(page: Page, tingkat: number) {
    await page.locator('select').first().selectOption(String(tingkat));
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
        // Abaikan
    }
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Master Eselon', () => {

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        await ensureE2EAdmin(page);
        await ctx.close();
    });

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);
        await page.goto('/master-eselon', { waitUntil: 'domcontentloaded' });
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
    test('User bisa menambah Eselon baru (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Eselon ${Date.now()}`;

        await openTambahModal(page);
        await pilihTingkat(page, 2); // ← TAMBAH
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        await btnSimpan.click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('heading', { name: 'Tambah Eselon' })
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
            page.getByRole('heading', { name: 'Tambah Eselon' })
        ).toBeVisible();
    });

    // =========================================
    // 4. ERROR HANDLING — Duplikat
    // =========================================
    test('UI harus menampilkan error duplikat dari backend (Error Handling)', async ({
        page,
    }) => {
        const duplicateName = `[E2E] Duplikat ${Date.now()}`;

        await openTambahModal(page);
        await pilihTingkat(page, 2); // ← TAMBAH
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(duplicateName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('heading', { name: 'Tambah Eselon' })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: duplicateName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await openTambahModal(page);
        await pilihTingkat(page, 2); // ← TAMBAH
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(duplicateName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        const errorLocator = page.locator('p.text-red-500');
        await expect(errorLocator.first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    // =========================================
    // 5. HAPPY PATH — Hapus
    // =========================================
    test('Alur hapus data dengan pembatalan dan konfirmasi akhir', async ({ page }) => {
        const testName = `[E2E] Hapus ${Date.now()}`;

        await openTambahModal(page);
        await pilihTingkat(page, 2); // ← TAMBAH
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(testName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: testName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: testName });
        const btnHapus = row.getByRole('button', { name: /Hapus/i });
        await expect(btnHapus).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await btnHapus.click();
        await expect(page.getByText('Hapus Eselon')).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
        await page.getByRole('button', { name: 'Batal' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        await btnHapus.click();
        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        await expect(
            page.getByRole('cell', { name: testName })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 6. HAPPY PATH — Edit
    // =========================================
    test('User bisa mengedit Eselon (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Edit ${Date.now()}`;

        await openTambahModal(page);
        await pilihTingkat(page, 2); // ← TAMBAH
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: uniqueName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniqueName });
        const btnEdit = row.getByRole('button', { name: 'Edit' });
        await btnEdit.click();

        await expect(
            page.getByRole('heading', { name: 'Edit Eselon' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await pilihTingkat(page, 3); // ← TAMBAH (ubah tingkat)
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
    // 7. ACCESSIBILITY — Escape (PERILAKU BARU)
    // =========================================
    test('Escape TIDAK menutup modal — tombol X tetap bisa (a11y)', async ({ page }) => {
        await openTambahModal(page);

        // 1. Tekan Escape → modal TETAP TERBUKA
        await page.keyboard.press('Escape');
        await expect(
            page.getByRole('heading', { name: 'Tambah Eselon' })
        ).toBeVisible({ timeout: TIMEOUT_SHORT });

        // 2. Klik backdrop → modal juga TETAP TERBUKA
        await page.mouse.click(10, 10);
        await expect(
            page.getByRole('heading', { name: 'Tambah Eselon' })
        ).toBeVisible();

        // 3. Klik tombol X → baru tutup
        await page.getByRole('button', { name: 'Tutup modal' }).click();
        await expect(
            page.getByRole('heading', { name: 'Tambah Eselon' })
        ).toBeHidden({ timeout: TIMEOUT_SHORT });
    });
});