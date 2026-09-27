import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession, cleanupE2EData } from './helpers';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = resolve(__dirname, 'fixtures');

const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;

// ==========================================
// HELPER
// ==========================================
async function openImportExportPage(page: Page): Promise<void> {
    await page.goto('/pegawai/import-export', { waitUntil: 'domcontentloaded' });

    await expect(
        page.getByRole('heading', { name: /Import \/ Export/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page.waitForTimeout(500);
}

async function skipIfChangePassword(page: Page): Promise<boolean> {
    return page.url().includes('/change-password');
}

function statCard(page: Page, label: string) {
    return page
        .locator('div.text-center')
        .filter({ hasText: new RegExp(label, 'i') })
        .locator('p.text-2xl');
}

// ==========================================
// DEBUG HELPER — log response API import
// ==========================================
function logImportResponses(page: Page, tag: string): void {
    page.on('response', async (res) => {
        const url = res.url();
        if (!url.includes('/pegawai/import')) return;

        try {
            const body = await res.json();
            console.log(
                `[DEBUG ${tag}] ${res.request().method()} ${url} → ${res.status()}`
            );
            console.log(
                `[DEBUG ${tag}] Response body:`,
                JSON.stringify(body, null, 2)
            );
        } catch {
            console.log(
                `[DEBUG ${tag}] ${res.request().method()} ${url} → ${res.status()} (non-JSON)`
            );
        }
    });
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Pegawai — Import/Export Excel', () => {
    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);

        if (await skipIfChangePassword(page)) {
            test.skip();
            return;
        }

        await cleanupE2EData(page);
    });

    test.afterEach(async ({ page }) => {
        if (await skipIfChangePassword(page)) return;
        await cleanupE2EData(page);
    });

    // =========================================
    // 1. SMOKE
    // =========================================
    test('Halaman Import/Export tampil dengan semua section', async ({ page }) => {
        await openImportExportPage(page);

        await expect(page.getByRole('heading', { name: /Export Excel/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /Export Excel/i })).toBeVisible();
        await expect(page.getByRole('button', { name: /Download Template/i })).toBeVisible();

        await expect(page.getByRole('heading', { name: /Import Excel/i })).toBeVisible();
        await expect(page.locator('input[type="file"]')).toBeVisible();
    });

    // =========================================
    // 2. EXPORT EXCEL
    // =========================================
    test('Klik Export Excel — file .xlsx ter-download', async ({ page }) => {
        await openImportExportPage(page);

        const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: TIMEOUT_MEDIUM }),
            page.getByRole('button', { name: /Export Excel/i }).click(),
        ]);

        const filename = download.suggestedFilename();
        expect(filename).toMatch(/pegawai-export.*\.xlsx$/);

        const path = await download.path();
        expect(path).toBeTruthy();
    });

    // =========================================
    // 3. DOWNLOAD TEMPLATE
    // =========================================
    test('Klik Download Template — file .xlsx ter-download', async ({ page }) => {
        await openImportExportPage(page);

        const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: TIMEOUT_MEDIUM }),
            page.getByRole('button', { name: /Download Template/i }).click(),
        ]);

        const filename = download.suggestedFilename();
        expect(filename).toMatch(/pegawai-template.*\.xlsx$/);
    });

    // =========================================
    // 4. PREVIEW KOSONG
    // =========================================
    test('Upload template kosong — preview 0 baris', async ({ page }) => {
        await openImportExportPage(page);

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles(resolve(FIXTURES, 'template-empty.xlsx'));

        await expect(page.getByText(/template-empty.xlsx/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByRole('button', { name: /^Preview$/ }).click();

        await expect(page.getByText(/Ringkasan Preview/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await expect(statCard(page, 'Total Baris')).toHaveText('0');
    });

    // =========================================
    // 5. PREVIEW VALID
    // =========================================
    test('Upload import valid — preview 2 baris akan di-insert', async ({ page }) => {
        logImportResponses(page, 'Preview');

        await openImportExportPage(page);

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles(resolve(FIXTURES, 'import-valid.xlsx'));

        await expect(page.getByText(/import-valid.xlsx/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByRole('button', { name: /^Preview$/ }).click();

        await expect(page.getByText(/Ringkasan Preview/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await expect(statCard(page, 'Total Baris')).toHaveText('2');
        await expect(statCard(page, 'Akan Di-insert')).toHaveText('2');

        await expect(page.getByRole('button', { name: /Konfirmasi Import/i })).toBeVisible();
    });

    // =========================================
    // 6. PREVIEW INVALID
    // =========================================
    test('Upload import invalid — preview tampilkan error', async ({ page }) => {
        await openImportExportPage(page);

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles(resolve(FIXTURES, 'import-invalid.xlsx'));

        await expect(page.getByText(/import-invalid.xlsx/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByRole('button', { name: /^Preview$/ }).click();

        await expect(page.getByText(/Baris Error:/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await expect(page.getByRole('button', { name: /Konfirmasi Import/i })).toBeHidden();
    });

    // =========================================
    // 7. PREVIEW SKIP EXISTING
    // =========================================
    test('Upload NIP existing — preview skip 1 baris', async ({ page }) => {
        await openImportExportPage(page);

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles(resolve(FIXTURES, 'import-skip.xlsx'));

        await expect(page.getByText(/import-skip.xlsx/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByRole('button', { name: /^Preview$/ }).click();

        await expect(page.getByText(/Ringkasan Preview/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await expect(statCard(page, 'Total Baris')).toHaveText('1');
        await expect(statCard(page, 'Di-skip')).toHaveText('1');
        await expect(statCard(page, 'Akan Di-insert')).toHaveText('0');

        await expect(page.getByRole('button', { name: /Konfirmasi Import/i })).toBeHidden();
    });

    // =========================================
    // 8. COMMIT IMPORT
    // =========================================
    test('Commit import — data berhasil di-insert', async ({ page }) => {
        logImportResponses(page, 'Commit');

        await openImportExportPage(page);

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles(resolve(FIXTURES, 'import-valid.xlsx'));
        await expect(page.getByText(/import-valid.xlsx/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await page.getByRole('button', { name: /^Preview$/ }).click();

        const btnKonfirmasi = page.getByRole('button', { name: /Konfirmasi Import/i });
        await expect(btnKonfirmasi).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await btnKonfirmasi.click();

        await expect(page.getByText(/Import Berhasil/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await expect(statCard(page, 'Berhasil Insert')).toHaveText('2');
    });

    // =========================================
    // 9. RESET
    // =========================================
    test('Klik Reset — form kembali kosong', async ({ page }) => {
        await openImportExportPage(page);

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles(resolve(FIXTURES, 'import-valid.xlsx'));

        await expect(page.getByText(/import-valid.xlsx/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByRole('button', { name: /^Reset$/ }).click();

        await expect(page.getByText(/import-valid.xlsx/i)).toBeHidden({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 10. VALIDASI EXTENSION
    // =========================================
    test('Upload file .txt — error extension', async ({ page }) => {
        await openImportExportPage(page);

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles({
            name: 'test.txt',
            mimeType: 'text/plain',
            buffer: Buffer.from('bukan excel'),
        });

        await expect(page.getByText(/File harus berformat .xlsx/i)).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 11. NAVIGASI DARI /pegawai
    // =========================================
    test('Tombol Import/Export di /pegawai navigasi ke halaman import-export', async ({ page }) => {
        await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(500);

        const btnImportExport = page.getByRole('link', { name: /Import\/Export/i });
        await expect(btnImportExport).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await btnImportExport.click();

        await expect(page).toHaveURL(/\/pegawai\/import-export/);
        await expect(page.getByRole('heading', { name: /Import \/ Export/i })).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });
});