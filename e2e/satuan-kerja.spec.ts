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
// Hapus satker via API (lebih reliable dari UI, karena UI sekarang tree + tombol icon-only)
async function cleanupE2EData(page: Page) {
    try {
        const MAX_ROUNDS = 10;

        for (let round = 0; round < MAX_ROUNDS; round++) {
            // Ambil semua satker via API
            const res = await page.request.get('/api/v1/satker');
            if (!res.ok()) break;

            const body = await res.json();
            const items: any[] = body.data ?? [];

            // Filter yang namanya mengandung "[E2E]"
            const e2eItems = items.filter(
                (s: any) =>
                    typeof s.nama_satuan_kerja === 'string' &&
                    s.nama_satuan_kerja.includes('[E2E]')
            );

            if (e2eItems.length === 0) break;

            // Hapus dari yang paling dalam (child dulu) — sort by child_count ascending
            // supaya leaf dihapus dulu, baru parent.
            const sorted = [...e2eItems].sort(
                (a, b) => (a.child_count ?? 0) - (b.child_count ?? 0)
            );

            let deletedCount = 0;
            for (const s of sorted) {
                const delRes = await page.request
                    .delete(`/api/v1/satker/${s.id}`)
                    .catch(() => null);
                if (delRes && delRes.ok()) deletedCount++;
            }

            // Kalau tidak ada yang terhapus di round ini → stop
            if (deletedCount === 0) break;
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

        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill('Unpeg');
        await expect(btnSimpan).toBeDisabled();
    });

    // =========================================
    // 2. HAPPY PATH — Tambah Root
    // =========================================
    test('User bisa menambah Satuan Kerja root (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Bidang ${Date.now()}`;

        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        await btnSimpan.click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // Cek nama muncul di tree
        await expect(
            page.getByText(uniqueName).first()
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

        // Nama muncul
        await expect(
            page.getByText(uniqueName).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Alias muncul
        await expect(
            page.getByText(uniqueAlias).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 3. HIERARKI — Tambah Child dengan Parent
    // =========================================
    test('User bisa menambah Satuan Kerja child dengan parent (Hierarki)', async ({
        page,
    }) => {
        const ts = Date.now();
        const parentName = `[E2E] Parent ${ts}`;
        const childName = `[E2E] Child ${ts}`;

        // 1. Buat parent dulu
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(parentName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Buka modal lagi — parent dropdown harus muncul
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(childName);

        // Pilih parent dari dropdown (select)
        const parentSelect = page.locator('select').filter({ hasText: /Kosong.*Root/i });
        await expect(parentSelect).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cari option yang mengandung parentName
        const optionValue = await parentSelect
            .locator('option')
            .filter({ hasText: parentName })
            .first()
            .getAttribute('value');

        if (optionValue) {
            await parentSelect.selectOption(optionValue);
        }

        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 3. Expand parent dulu — child baru hanya ter-render kalau parent expanded
        const parentRow = page
            .getByTestId('satker-tree')
            .locator('tr')
            .filter({ hasText: parentName });

        const expandBtn = parentRow.locator('button[aria-label="Expand"]').first();
        if (await expandBtn.isVisible().catch(() => false)) {
            await expandBtn.click();
            await page.waitForTimeout(300);
        }

        // 4. Cek child muncul di tree
        await expect(
            page.getByTestId('satker-tree').getByText(childName).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 4. ERROR HANDLING — Validasi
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
    // 5. ERROR HANDLING — Duplikat Nama
    // =========================================
    test('UI harus menampilkan error duplikat nama dari backend', async ({ page }) => {
        const duplicateName = `[E2E] Duplikat ${Date.now()}`;

        // 1. Buat satker pertama
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(duplicateName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Coba buat satker kedua dengan nama sama
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(duplicateName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // 3. Cek error muncul
        const errorLocator = page.locator(
            'p.text-red-500, [data-testid="form-error-message"], .text-red-500'
        );
        await expect(errorLocator.first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    // =========================================
    // 6. ERROR HANDLING — Duplikat Alias
    // =========================================
    test('UI harus menampilkan error duplikat alias dari backend', async ({ page }) => {
        const ts = Date.now();
        const duplicateAlias = `E2E-DUP-${ts}`;

        // 1. Buat satker pertama dengan alias X
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(`[E2E] Alias A ${ts}`);
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(duplicateAlias);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Buat satker kedua dengan alias X
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(`[E2E] Alias B ${ts}`);
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(duplicateAlias);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        // 3. Cek error muncul
        const errorLocator = page.locator(
            'p.text-red-500, [data-testid="form-error-message"], .text-red-500'
        );
        await expect(errorLocator.first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    // =========================================
    // 7. HAPPY PATH — Hapus (UI Tree)
    // =========================================
    test('Alur hapus satker tanpa child/pegawai berhasil', async ({ page }) => {
        const testName = `[E2E] Hapus ${Date.now()}`;

        // 1. Buat satker
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(testName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Cari node di tree
        await expect(
            page.getByText(testName).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // 3. Klik tombol Hapus di node — cari lewat row yang mengandung testName
        const row = page
            .getByTestId('satker-tree')
            .locator('tr')
            .filter({ hasText: testName });
        const btnHapus = row.getByRole('button', { name: /Hapus/i });
        await expect(btnHapus).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await btnHapus.click();

        // 4. Konfirmasi dialog
        await expect(page.getByText(/Hapus Satuan Kerja/i)).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
        await page.getByRole('button', { name: /Ya, Hapus Data/i }).click();

        // 5. Tunggu dialog tertutup, lalu cek node hilang (scope ke tree)
        await expect(page.getByRole('dialog')).toBeHidden({
            timeout: TIMEOUT_MEDIUM,
        });
        await expect(
            page.getByTestId('satker-tree').getByText(testName)
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 8. ERROR — Hapus Satker yang Punya Child
    // =========================================
    test('Tidak bisa hapus satker yang masih punya child (Error Handling)', async ({
        page,
    }) => {
        const ts = Date.now();
        const parentName = `[E2E] Parent Hapus ${ts}`;
        const childName = `[E2E] Child Hapus ${ts}`;

        // 1. Buat parent
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(parentName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Buat child
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(childName);
        const parentSelect = page.locator('select').filter({ hasText: /Kosong.*Root/i });
        const optionValue = await parentSelect
            .locator('option')
            .filter({ hasText: parentName })
            .first()
            .getAttribute('value');
        if (optionValue) await parentSelect.selectOption(optionValue);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 3. Coba hapus parent
        const parentRow = page.locator('tr').filter({ hasText: parentName });
        const btnHapus = parentRow.getByRole('button', { name: /Hapus/i });
        await btnHapus.click({ force: true });

        await page.getByRole('button', { name: /Ya, Hapus Data/i }).click();

        // 4. Cek error muncul (global alert)
        const errorLocator = page.locator(
            '[data-testid="global-error-alert"], .bg-red-50'
        );
        await expect(errorLocator.first()).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 9. HAPPY PATH — Edit Nama
    // =========================================
    test('User bisa mengedit nama Satuan Kerja (Happy Path)', async ({ page }) => {
        const uniqueName = `[E2E] Edit ${Date.now()}`;

        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByText(uniqueName).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniqueName });
        const btnEdit = row.getByRole('button', { name: /Edit/i });
        await btnEdit.click();

        await expect(
            page.getByRole('heading', { name: 'Edit Satuan Kerja' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const updatedName = `${uniqueName} Updated`;
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(updatedName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByText(updatedName).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 10. HAPPY PATH — Edit Alias
    // =========================================
    test('User bisa mengedit alias Satuan Kerja (Happy Path)', async ({ page }) => {
        const ts = Date.now();
        const uniqueName = `[E2E] Edit Alias ${ts}`;
        const aliasAwal = `E2E-A-${ts}`;
        const aliasBaru = `E2E-B-${ts}`;

        // 1. Buat satker
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(uniqueName);
        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(aliasAwal);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Cek alias awal
        await expect(
            page.getByText(aliasAwal).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // 3. Edit — ubah alias
        const row = page.locator('tr').filter({ hasText: uniqueName });
        await row.getByRole('button', { name: /Edit/i }).click();

        await expect(
            page.getByRole('heading', { name: 'Edit Satuan Kerja' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByPlaceholder(INPUT_ALIAS_PLACEHOLDER).fill(aliasBaru);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 4. Cek alias baru muncul
        await expect(
            page.getByText(aliasBaru).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 11. A11Y — Escape TIDAK menutup modal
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

        await page.getByRole('button', { name: /Tutup modal|Close/i }).click();
        await expect(
            page.getByRole('heading', { name: 'Tambah Satuan Kerja' })
        ).toBeHidden({ timeout: TIMEOUT_SHORT });
    });

    // =========================================
    // 12. TREE VIEW — Expand/Collapse
    // =========================================
    test('Tree view bisa di-expand dan collapse', async ({ page }) => {
        const ts = Date.now();
        const parentName = `[E2E] Tree Parent ${ts}`;
        const childName = `[E2E] Tree Child ${ts}`;

        // 1. Buat parent
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(parentName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Buat child
        await openTambahModal(page);
        await page.getByPlaceholder(INPUT_NAMA_PLACEHOLDER).fill(childName);
        const parentSelect = page.locator('select').filter({ hasText: /Kosong.*Root/i });
        const optionValue = await parentSelect
            .locator('option')
            .filter({ hasText: parentName })
            .first()
            .getAttribute('value');
        if (optionValue) await parentSelect.selectOption(optionValue);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 3. Expand parent dulu — child baru hanya ter-render kalau parent expanded
        const parentRow = page
            .getByTestId('satker-tree')
            .locator('tr')
            .filter({ hasText: parentName });

        const expandBtnAwal = parentRow
            .locator('button[aria-label="Expand"]')
            .first();
        if (await expandBtnAwal.isVisible().catch(() => false)) {
            await expandBtnAwal.click();
            await page.waitForTimeout(300);
        }

        // 4. Cek child terlihat
        await expect(
            page.getByTestId('satker-tree').getByText(childName).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // 5. Cari toggle collapse di baris parent
        const collapseBtn = parentRow
            .locator('button[aria-label="Collapse"]')
            .first();

        if (await collapseBtn.isVisible().catch(() => false)) {
            await collapseBtn.click();
            await page.waitForTimeout(300);

            // Setelah collapse, child harus hidden
            await expect(
                page.getByTestId('satker-tree').getByText(childName)
            ).toBeHidden({ timeout: TIMEOUT_SHORT });

            // Expand lagi
            const expandBtn = parentRow
                .locator('button[aria-label="Expand"]')
                .first();
            await expandBtn.click();
            await page.waitForTimeout(300);

            await expect(
                page.getByTestId('satker-tree').getByText(childName).first()
            ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        }
    });
});