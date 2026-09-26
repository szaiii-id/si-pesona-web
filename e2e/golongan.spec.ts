import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const PLACEHOLDER_KODE_RUANG = 'Contoh: III/a';
const PLACEHOLDER_NAMA_PANGKAT = 'Contoh: Penata Muda';
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN INTERAKTIF
// ==========================================
async function waitForInteractivePage(page: Page) {
    await expect(
        page.getByRole('heading', { name: /Master Golongan/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    const btnTambah = page.getByRole('button', { name: /Tambah Golongan/i });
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
    const btnTambah = page.getByRole('button', { name: /Tambah Golongan/i });
    const headingModal = page.getByRole('heading', { name: 'Tambah Golongan' });

    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        if (await headingModal.isVisible().catch(() => false)) {
            await page.waitForTimeout(300);
            return;
        }

        await btnTambah.click({ force: true }).catch(() => {});
        await page.waitForTimeout(500);

        if (await headingModal.isVisible().catch(() => false)) {
            await page.waitForTimeout(300);
            return;
        }
        await page.waitForTimeout(1000);
    }

    throw new Error(
        `Modal "Tambah Golongan" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`
    );
}

// ==========================================
// HELPER — ISI FORM GOLONGAN
// ==========================================
async function fillFormGolongan(
    page: Page,
    kodeRuang: string,
    namaPangkat: string,
    kategori: 'PNS' | 'PPPK' | 'NON-ASN' = 'PNS'
) {
    const selectKategori = page.locator('select').first();
    await selectKategori.selectOption(kategori);

    await page.getByPlaceholder(PLACEHOLDER_KODE_RUANG).fill(kodeRuang);
    await page.getByPlaceholder(PLACEHOLDER_NAMA_PANGKAT).fill(namaPangkat);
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
// HELPER — PASTIKAN DI DASHBOARD (bukan /change-password)
// ==========================================
// Kalau admin punya must_change_password=true, login akan
// redirect ke /change-password. Test ini butuh akses ke /dashboard.
// Solusi: skip test kalau berada di /change-password.
async function skipIfChangePassword(page: Page): Promise<boolean> {
    if (page.url().includes('/change-password')) {
        return true;
    }
    return false;
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Master Golongan', () => {

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);

        // Kalau di /change-password, skip seluruh test
        if (await skipIfChangePassword(page)) {
            test.skip();
            return;
        }

        await page.goto('/master-golongan', { waitUntil: 'domcontentloaded' });
        await waitForInteractivePage(page);
    });

    test.afterEach(async ({ page }) => {
        // Skip cleanup kalau di /change-password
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

        await page.getByPlaceholder(PLACEHOLDER_KODE_RUANG).fill('   ');
        await page.getByPlaceholder(PLACEHOLDER_NAMA_PANGKAT).fill('   ');
        await expect(btnSimpan).toBeDisabled();
    });

    test('Tombol simpan harus tetap disable jika hanya sebagian field terisi (Usability)', async ({ page }) => {
        await openTambahModal(page);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });

        await page.getByPlaceholder(PLACEHOLDER_KODE_RUANG).fill('[E2E] TEST');
        await expect(btnSimpan).toBeDisabled();

        await page.getByPlaceholder(PLACEHOLDER_NAMA_PANGKAT).fill('[E2E] Pangkat Test');
        await expect(btnSimpan).toBeEnabled();
    });

    // =========================================
    // 2. HAPPY PATH — Tambah
    // =========================================
    test('User bisa menambah Golongan baru (Happy Path)', async ({ page }) => {
        const uniqueKode = `E2E${Date.now()}`;
        const uniquePangkat = `[E2E] Pangkat ${Date.now()}`;

        await openTambahModal(page);
        await fillFormGolongan(page, uniqueKode, uniquePangkat, 'PNS');

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled();
        await btnSimpan.click({ force: true });

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('heading', { name: 'Tambah Golongan' })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: uniquePangkat }).first()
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
            page.getByRole('heading', { name: 'Tambah Golongan' })
        ).toBeVisible();
    });

    // =========================================
    // 4. ERROR HANDLING — Duplikat
    // =========================================
    test('UI harus menampilkan error duplikat dari backend (Error Handling)', async ({
        page,
    }) => {
        const uniqueKode = `DUP${Date.now()}`;
        const uniquePangkat = `[E2E] Duplikat ${Date.now()}`;

        await openTambahModal(page);
        await fillFormGolongan(page, uniqueKode, uniquePangkat, 'PNS');
        await page.getByRole('button', { name: 'Simpan Data' }).click({ force: true });

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('heading', { name: 'Tambah Golongan' })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('cell', { name: uniquePangkat }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await openTambahModal(page);
        await fillFormGolongan(page, uniqueKode, uniquePangkat, 'PNS');
        await page.getByRole('button', { name: 'Simpan Data' }).click({ force: true });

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
        const uniqueKode = `DEL${Date.now()}`;
        const uniquePangkat = `[E2E] Hapus ${Date.now()}`;

        await openTambahModal(page);
        await fillFormGolongan(page, uniqueKode, uniquePangkat, 'PNS');
        await page.getByRole('button', { name: 'Simpan Data' }).click({ force: true });

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: uniquePangkat }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniquePangkat });
        const btnHapus = row.getByRole('button', { name: /Hapus/i });
        await expect(btnHapus).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await btnHapus.click();
        await expect(page.getByText('Hapus Golongan')).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
        await page.getByRole('button', { name: 'Batal' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        await btnHapus.click();
        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click();
        await expect(page.getByText('Apakah Anda yakin ingin menghapus')).toBeHidden();

        await expect(
            page.getByRole('cell', { name: uniquePangkat })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 6. HAPPY PATH — Edit
    // =========================================
    test('User bisa mengedit Golongan (Happy Path)', async ({ page }) => {
        const uniqueKode = `EDIT${Date.now()}`;
        const uniquePangkat = `[E2E] Edit ${Date.now()}`;

        await openTambahModal(page);
        await fillFormGolongan(page, uniqueKode, uniquePangkat, 'PNS');
        await page.getByRole('button', { name: 'Simpan Data' }).click({ force: true });

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: uniquePangkat }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniquePangkat });
        const btnEdit = row.getByRole('button', { name: 'Edit' });
        await btnEdit.click();

        await expect(
            page.getByRole('heading', { name: 'Edit Golongan' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const updatedPangkat = uniquePangkat + ' Updated';
        await page.getByPlaceholder(PLACEHOLDER_NAMA_PANGKAT).fill(updatedPangkat);
        await page.getByRole('button', { name: 'Simpan Data' }).click({ force: true });

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: updatedPangkat })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. ACCESSIBILITY — Escape & X
    // =========================================
    test('Escape TIDAK menutup modal — tombol X tetap bisa (a11y)', async ({ page }) => {
        await openTambahModal(page);

        // 1. Tekan Escape → modal TETAP TERBUKA
        await page.keyboard.press('Escape');
        await expect(
            page.getByRole('heading', { name: 'Tambah Golongan' })
        ).toBeVisible({ timeout: TIMEOUT_SHORT });

        // 2. Klik backdrop → modal juga TETAP TERBUKA
        await page.mouse.click(10, 10);
        await expect(
            page.getByRole('heading', { name: 'Tambah Golongan' })
        ).toBeVisible();

        // 3. Klik tombol X → baru tutup
        await page.getByRole('button', { name: 'Tutup modal' }).click();
        await expect(
            page.getByRole('heading', { name: 'Tambah Golongan' })
        ).toBeHidden({ timeout: TIMEOUT_SHORT });
    });
});