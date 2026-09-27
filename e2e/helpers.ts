import { expect, type Page } from '@playwright/test';

// ==========================================
// KONSTANTA — KREDENSIAL E2E
// ==========================================
export const E2E_NIP = '196812251998031004';
export const E2E_PASSWORD = 'sipesona01';

// Password baru setelah ganti password.
// SAMA dengan E2E_PASSWORD — supaya test berikutnya tetap bisa login
// dengan kredensial yang sama (BE set must_change_password=false).
export const E2E_NEW_PASSWORD = E2E_PASSWORD;

export const E2E_ROLE = 'admin';

// ==========================================
// KONSTANTA TIMEOUT
// ==========================================
const TIMEOUT_SHORT = 15_000;
const TIMEOUT_LONG = 30_000;
const LOGIN_MAX_RETRY = 3;

// ==========================================
// HELPER: CLEAR SESSION
// ==========================================
export async function clearSession(page: Page): Promise<void> {
    try {
        await page.context().clearCookies();

        const currentURL = page.url();
        if (currentURL && !currentURL.startsWith('about:')) {
            await page
                .evaluate(() => {
                    try {
                        localStorage.clear();
                        sessionStorage.clear();
                    } catch {
                        // ignore
                    }
                })
                .catch(() => {});
        }

        await page.goto('about:blank').catch(() => {});
    } catch {
        // ignore
    }
}

// ==========================================
// HELPER: LOGIN SEBAGAI ADMIN E2E (WITH RETRY)
// ==========================================
export async function loginAsAdmin(page: Page): Promise<void> {
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= LOGIN_MAX_RETRY; attempt++) {
        try {
            await doLoginAsAdmin(page);
            return;
        } catch (error) {
            lastError = error;

            if (attempt < LOGIN_MAX_RETRY) {
                await clearSession(page).catch(() => {});
                await page.waitForTimeout(1500);
            }
        }
    }

    throw lastError;
}

// ==========================================
// HELPER INTERNAL: DO LOGIN
// ==========================================
// Alur:
//  1. Buka /login, isi NIP + password, klik Masuk
//  2. Tunggu redirect ke /dashboard ATAU /change-password
//  3. Kalau /change-password → ganti password → tunggu /dashboard
async function doLoginAsAdmin(page: Page): Promise<void> {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    await expect(
        page.getByRole('heading', { name: /Masuk ke Akun Anda/i })
    ).toBeVisible({ timeout: TIMEOUT_SHORT });

    const nipInput = page
        .locator('input#nip, input[autocomplete="username"], input[name="nip"]')
        .first();
    await expect(nipInput).toBeVisible({ timeout: TIMEOUT_SHORT });
    await nipInput.click();
    await nipInput.fill('');
    await nipInput.fill(E2E_NIP);
    await nipInput.blur();

    const passwordInput = page
        .locator('input#password, input[type="password"]')
        .first();
    await expect(passwordInput).toBeVisible({ timeout: TIMEOUT_SHORT });
    await passwordInput.click();
    await passwordInput.fill('');
    await passwordInput.fill(E2E_PASSWORD);
    await passwordInput.blur();

    await page.waitForTimeout(200);

    const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
    await expect(btnMasuk).toBeEnabled({ timeout: TIMEOUT_LONG });
    await btnMasuk.click();

    // Tunggu salah satu: /dashboard atau /change-password
    await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
        timeout: TIMEOUT_LONG,
    });

    await page.waitForTimeout(500);

    // Kalau di /change-password, ganti password DULU
    if (page.url().includes('/change-password')) {
        await handleChangePassword(page);
    }
}

// ==========================================
// HELPER INTERNAL: HANDLE CHANGE PASSWORD
// ==========================================
// Dipanggil setelah login, kalau BE set must_change_password=true.
// Ganti password ke E2E_NEW_PASSWORD.
//
// Setelah ini, BE set must_change_password=false
// → login berikutnya langsung ke /dashboard.
async function handleChangePassword(page: Page): Promise<void> {
    console.log('[E2E Login] 🔧 Redirect ke /change-password — ganti password...');

    // Tunggu form muncul
    await expect(
        page.getByRole('heading', { name: /Ganti Password|Ubah Password|Change Password/i })
    ).toBeVisible({ timeout: TIMEOUT_LONG });

    // Input password (berdasarkan urutan)
    const passwordInputs = page.locator('input[type="password"]');
    const count = await passwordInputs.count();

    if (count >= 1) {
        // Password lama
        await passwordInputs.nth(0).fill(E2E_PASSWORD);
    }
    if (count >= 2) {
        // Password baru
        await passwordInputs.nth(1).fill(E2E_NEW_PASSWORD);
    }
    if (count >= 3) {
        // Konfirmasi password
        await passwordInputs.nth(2).fill(E2E_NEW_PASSWORD);
    }

    // Submit
    const btnSubmit = page.getByRole('button', {
        name: /Simpan|Ganti|Ubah|Submit|Kirim/i,
    });
    await expect(btnSubmit).toBeEnabled({ timeout: TIMEOUT_LONG });
    await btnSubmit.click();

    // Tunggu redirect ke /dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_LONG });

    console.log('[E2E Login] ✅ Password berhasil diganti → redirect ke /dashboard');

    await page.waitForTimeout(500);
}

// ==========================================
// HELPER: LOGOUT
// ==========================================
export async function logout(page: Page): Promise<void> {
    const btnKeluar = page.getByRole('button', { name: /Keluar/i });
    await expect(btnKeluar).toBeVisible({ timeout: 10_000 });
    await btnKeluar.click({ force: true });

    await expect(page.getByText('Keluar dari Aplikasi')).toBeVisible({
        timeout: 10_000,
    });

    const btnKonfirmasi = page.getByRole('button', {
        name: /^(Ya|OK|Lanjut|Konfirmasi)/i,
    });
    await expect(btnKonfirmasi).toBeVisible({ timeout: 5_000 });
    await btnKonfirmasi.click({ force: true });

    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
}

// ==========================================
// HELPER: CLEANUP DATA E2E
// ==========================================
/**
 * Cleanup data E2E dari halaman /pegawai.
 * Hapus semua pegawai dengan nama prefix "[E2E]".
 *
 * Dipakai di afterEach test import/export.
 */
export async function cleanupE2EData(page: Page): Promise<void> {
    try {
        await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(500);

        // Loop hapus — max 20 iterasi (safety)
        for (let i = 0; i < 20; i++) {
            const firstRow = page.getByRole('row', { name: /\[E2E\]/i }).first();
            if (!(await firstRow.isVisible().catch(() => false))) break;

            await firstRow
                .getByRole('button', { name: /Hapus/i })
                .click()
                .catch(() => {});
            await page.waitForTimeout(300);

            const btnKonfirmasi = page.getByRole('button', {
                name: /Ya, Hapus Data/i,
            });
            if (await btnKonfirmasi.isVisible().catch(() => false)) {
                await btnKonfirmasi.click().catch(() => {});
            }
            await page.waitForTimeout(500);
        }
    } catch {
        // Cleanup best-effort — abaikan error
    }
}