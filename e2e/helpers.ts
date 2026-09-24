import { expect, type Page } from '@playwright/test';

// ==========================================
// KONSTANTA — KREDENSIAL E2E
// ==========================================
export const E2E_NIP = 'e2eadmin001';
export const E2E_PASSWORD = 'e2eadmin12345';
export const E2E_ROLE = 'admin';

const BACKEND_URL = 'http://localhost:8080';

// ==========================================
// KONSTANTA TIMEOUT
// ==========================================
const TIMEOUT_SHORT = 15_000;
const TIMEOUT_LONG = 30_000;   // untuk backend sibuk saat full suite

// ==========================================
// HELPER: REGISTER ADMIN E2E (IDEMPOTENT)
// ✅ FIX: Explicit timeout + re-throw kalau gagal
// ==========================================
export async function ensureE2EAdmin(page: Page): Promise<void> {
    try {
        const response = await page.request.post(
            `${BACKEND_URL}/api/v1/auth/register`,
            {
                data: { nip: E2E_NIP, password: E2E_PASSWORD, role: E2E_ROLE },
                timeout: 30_000,
            }
        );

        if (response.status() === 201) {
            console.log(`[E2E] Admin ${E2E_NIP} berhasil dibuat.`);
        } else if (response.status() === 409) {
            console.log(`[E2E] Admin ${E2E_NIP} sudah ada, lanjut.`);
        } else {
            const body = await response.text();
            throw new Error(
                `[E2E] Register admin return status ${response.status()}: ${body}`
            );
        }
    } catch (err) {
        console.error('[E2E] Gagal register admin:', err);
        throw err;
    }
}

// ==========================================
// HELPER: LOGIN SEBAGAI ADMIN E2E
// ==========================================
export async function loginAsAdmin(page: Page): Promise<void> {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    await expect(
        page.getByRole('heading', { name: /Masuk ke Akun Anda/i })
    ).toBeVisible({ timeout: TIMEOUT_SHORT });

    const nipInput = page
        .locator('input#nip, input[autocomplete="username"], input[name="nip"]')
        .first();
    await expect(nipInput).toBeVisible({ timeout: TIMEOUT_SHORT });
    await nipInput.fill(E2E_NIP);

    const passwordInput = page
        .locator('input#password, input[type="password"]')
        .first();
    await expect(passwordInput).toBeVisible({ timeout: TIMEOUT_SHORT });
    await passwordInput.fill(E2E_PASSWORD);

    // Trigger blur supaya form validasi jalan
    await passwordInput.blur();

    // Tunggu tombol enable dengan timeout 30s
    const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
    await expect(btnMasuk).toBeEnabled({ timeout: TIMEOUT_LONG });
    await btnMasuk.click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_LONG });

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

// ==========================================
// HELPER: CLEAR SESSION
// ✅ FIX: Navigasi ke origin valid dulu, bukan about:blank
// about:blank tidak punya origin → localStorage tidak bisa diakses di WebKit
// ==========================================
export async function clearSession(page: Page): Promise<void> {
    try {
        // Navigasi ke halaman login (origin valid)
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => {
            try {
                localStorage.clear();
                sessionStorage.clear();
            } catch {
                // abaikan
            }
        });
    } catch {
        // Fallback: clear cookies via context
        await page.context().clearCookies().catch(() => {});
    }
}