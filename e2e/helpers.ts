import { expect, type Page } from '@playwright/test';

// ==========================================
// KONSTANTA — KREDENSIAL E2E
// ==========================================
// Pakai admin dari seeder (bukan register baru).
// Kalau kamu jalankan `make seed-admin`, admin ini ada.
export const E2E_NIP = '196812251998031004';
export const E2E_PASSWORD = 'sipesona01';
export const E2E_ROLE = 'admin';

// ==========================================
// KONSTANTA TIMEOUT
// ==========================================
const TIMEOUT_SHORT = 15_000;
const TIMEOUT_LONG = 30_000;
const LOGIN_MAX_RETRY = 3;

// ==========================================
// HELPER: CLEAR SESSION (COOKIE + STORAGE)
// ==========================================
// Token sekarang di cookie httpOnly, bukan localStorage.
// Tapi kita tetap clear localStorage & sessionStorage
// untuk hindari state leak antar test.
//
// Juga navigate ke about:blank untuk reset DOM state
// (menghindari overlay/modal/loading yang tertinggal).
export async function clearSession(page: Page): Promise<void> {
    try {
        // 1. Clear cookie
        await page.context().clearCookies();

        // 2. Clear localStorage & sessionStorage
        //    Harus di halaman same-origin agar bisa access storage.
        //    Kalau halaman kosong, skip (akan di-clear di navigasi berikut).
        const currentURL = page.url();
        if (currentURL && !currentURL.startsWith('about:')) {
            await page.evaluate(() => {
                try {
                    localStorage.clear();
                    sessionStorage.clear();
                } catch {
                    // ignore — mungkin cross-origin
                }
            }).catch(() => {
                // ignore — halaman mungkin belum siap
            });
        }

        // 3. Navigate ke about:blank untuk reset DOM
        await page.goto('about:blank').catch(() => {
            // ignore
        });
    } catch {
        // ignore — clearSession tidak boleh bikin test fail
    }
}

// ==========================================
// HELPER: LOGIN SEBAGAI ADMIN E2E (WITH RETRY)
// ==========================================
// Login via UI. Cookie `jwt` di-set otomatis oleh BE.
// Tidak perlu simpan token — cookie disimpan browser.
//
// Retry up to 3x kalau flaky (network lambat, state leak, dsb).
export async function loginAsAdmin(page: Page): Promise<void> {
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= LOGIN_MAX_RETRY; attempt++) {
        try {
            await doLoginAsAdmin(page);
            return;   // ✅ sukses
        } catch (error) {
            lastError = error;

            if (attempt < LOGIN_MAX_RETRY) {
                // Retry: clear session dulu, tunggu sebentar, coba lagi
                await clearSession(page).catch(() => {});
                await page.waitForTimeout(1500);
            }
        }
    }

    // Semua attempt gagal — throw error terakhir
    throw lastError;
}

// ==========================================
// HELPER INTERNAL: DO LOGIN (single attempt)
// ==========================================
async function doLoginAsAdmin(page: Page): Promise<void> {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    // Tunggu heading login
    await expect(
        page.getByRole('heading', { name: /Masuk ke Akun Anda/i })
    ).toBeVisible({ timeout: TIMEOUT_SHORT });

    // ─── NIP ───
    const nipInput = page
        .locator('input#nip, input[autocomplete="username"], input[name="nip"]')
        .first();
    await expect(nipInput).toBeVisible({ timeout: TIMEOUT_SHORT });
    await nipInput.click();
    await nipInput.fill('');
    await nipInput.fill(E2E_NIP);
    await nipInput.blur();

    // ─── Password ───
    const passwordInput = page
        .locator('input#password, input[type="password"]')
        .first();
    await expect(passwordInput).toBeVisible({ timeout: TIMEOUT_SHORT });
    await passwordInput.click();
    await passwordInput.fill('');
    await passwordInput.fill(E2E_PASSWORD);
    await passwordInput.blur();

    // ─── Tunggu tombol enabled ───
    // Kasih jeda kecil biar Svelte sempat re-render
    await page.waitForTimeout(200);

    const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
    await expect(btnMasuk).toBeEnabled({ timeout: TIMEOUT_LONG });
    await btnMasuk.click();

    // ─── Tunggu redirect ───
    // Redirect bisa ke /dashboard ATAU /change-password
    // (kalau must_change_password=true)
    await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
        timeout: TIMEOUT_LONG
    });

    await page.waitForTimeout(500);
}

// ==========================================
// HELPER: LOGOUT
// ==========================================
export async function logout(page: Page): Promise<void> {
    const btnKeluar = page.getByRole('button', { name: /Keluar/i });
    await expect(btnKeluar).toBeVisible({ timeout: 10_000 });
    await btnKeluar.click({ force: true });

    await expect(
        page.getByText('Keluar dari Aplikasi')
    ).toBeVisible({ timeout: 10_000 });

    const btnKonfirmasi = page.getByRole('button', {
        name: /^(Ya|OK|Lanjut|Konfirmasi)/i
    });
    await expect(btnKonfirmasi).toBeVisible({ timeout: 5_000 });
    await btnKonfirmasi.click({ force: true });

    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
}