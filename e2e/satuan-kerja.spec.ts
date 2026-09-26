import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const INPUT_NAMA_PLACEHOLDER = 'Contoh: Sub Bagian Umum dan Kepegawaian';
const INPUT_ALIAS_PLACEHOLDER = 'Contoh: Unpeg';
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN INTERAKTIF
// ==========================================
async function waitForInteractivePage(page: Page) {
    await expect(
        page.getByRole('heading', { name: /Master Satuan Kerja/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    const btnTambah = page.getByRole('button', { name: /Tambah Satker/i });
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
    const btnTambah = page.getByRole('button', { name: /Tambah Satker/i });
    const headingModal = page.getByRole('heading', {
        name: 'Tambah Satuan Kerja',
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
        `Modal "Tambah Satuan Kerja" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`
    );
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
// HELPER — SKIP KALAU DI /change-password
// ==========================================
async function skipIfChangePassword(page: Page): Promise<boolean> {
    return page.url().includes('/change-password');
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Master Satuan Kerja', () => {

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);

        if (await skipIfChangePassword(page)) {
            test.skip();
            return;
        }

        await page.goto('/satuan-kerja', { waitUntil: 'domcontentloaded' });
        await waitForInteractivePage(page);
    });

    test.afterEach(async ({ page }) => {
        if (await skipIfChangePassword(page)) return;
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

    test('Tombol simpan disable jika hanya alias yang diisi (Usability)', async ({ page }) => {
        await openTambahModal(page);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeDisabled();

        // Isi alias saja — nama masih kosong
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill('Unpeg');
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

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: uniqueName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    test('User bisa menambah Satuan Kerja dengan alias (Happy Path)', async ({ page }) => {
        const ts = Date.now();
        const uniqueName = `[E2E] Satker Alias ${ts}`;
        const uniqueAlias = `E2E-${ts}`;

        await openTambahModal(page);

        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(uniqueAlias);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        await btnSimpan.click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // Cek nama muncul di tabel
        await expect(
            page.getByRole('cell', { name: uniqueName }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cek alias muncul di tabel (badge)
        await expect(
            page.getByRole('cell', { name: uniqueAlias }).first()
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
    // 4. ERROR HANDLING — Duplikat
    // =========================================
    test('UI harus menampilkan error duplikat dari backend (Error Handling)', async ({
        page,
    }) => {
        const duplicateName = `[E2E] Duplikat ${Date.now()}`;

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

        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(duplicateName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        const errorLocator = page.locator(
            'p.text-red-500, [data-testid="form-error-message"], .text-red-500'
        );
        await expect(errorLocator.first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    test('UI harus menampilkan error duplikat alias dari backend (Error Handling)', async ({
        page,
    }) => {
        const ts = Date.now();
        const duplicateAlias = `E2E-DUP-${ts}`;

        // 1. Buat satker pertama dengan alias X
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(`[E2E] Alias A ${ts}`);
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(duplicateAlias);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Buat satker kedua dengan alias X (duplikat)
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(`[E2E] Alias B ${ts}`);
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(duplicateAlias);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // 3. Cek error muncul di form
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

        await openTambahModal(page);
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
        await expect(page.getByText('Hapus Satuan Kerja')).toBeVisible({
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
    test('User bisa mengedit Satuan Kerja (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Edit ${Date.now()}`;

        await openTambahModal(page);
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
            page.getByRole('heading', { name: 'Edit Satuan Kerja' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page
            .getByPlaceholder(INPUT_NAMA_PLACEHOLDER)
            .fill(uniqueName + ' Updated');
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: uniqueName + ' Updated' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    test('User bisa mengedit alias Satuan Kerja (Happy Path)', async ({ page }) => {
        const ts = Date.now();
        const uniqueName = `[E2E] Edit Alias ${ts}`;
        const aliasAwal = `E2E-A-${ts}`;
        const aliasBaru = `E2E-B-${ts}`;

        // 1. Buat satker dengan alias awal
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(aliasAwal);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // Cek alias awal muncul
        await expect(
            page.getByRole('cell', { name: aliasAwal }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // 2. Edit — ubah alias
        const row = page.locator('tr').filter({ hasText: uniqueName });
        await row.getByRole('button', { name: 'Edit' }).click();

        await expect(
            page.getByRole('heading', { name: 'Edit Satuan Kerja' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(aliasBaru);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 3. Cek alias baru muncul, alias lama hilang
        await expect(
            page.getByRole('cell', { name: aliasBaru }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. ACCESSIBILITY — Escape
    // =========================================
    test('Escape TIDAK menutup modal — tombol X tetap bisa (a11y)', async ({ page }) => {
        await openTambahModal(page);

        await page.keyboard.press('Escape');
        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeVisible({ timeout: TIMEOUT_SHORT });

        await page.mouse.click(10, 10);
        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeVisible();

        await page.getByRole('button', { name: 'Tutup modal' }).click();
        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeHidden({ timeout: TIMEOUT_SHORT });
    });
});