import { expect, type Page } from '@playwright/test';

// ==========================================
// KONSTANTA — KREDENSIAL E2E
// ==========================================
export const E2E_NIP = 'e2eadmin001';
export const E2E_PASSWORD = 'e2eadmin12345';
export const E2E_ROLE = 'admin';

// Backend URL — dipakai untuk setup via API request
const BACKEND_URL = 'http://localhost:8080';

// ==========================================
// HELPER: REGISTER ADMIN E2E (IDEMPOTENT)
// ==========================================
// Dipanggil di `beforeAll` test suite yang butuh login.
// Aman dijalankan berkali-kali — kalau user sudah ada, abaikan error 409.
export async function ensureE2EAdmin(page: Page): Promise<void> {
    try {
        const response = await page.request.post(`${BACKEND_URL}/api/v1/auth/register`, {
            data: {
                nip: E2E_NIP,
                password: E2E_PASSWORD,
                role: E2E_ROLE
            }
        });

        if (response.status() === 201) {
            console.log(`[E2E] Admin ${E2E_NIP} berhasil dibuat.`);
        } else if (response.status() === 409) {
            console.log(`[E2E] Admin ${E2E_NIP} sudah ada, lanjut.`);
        } else {
            console.warn(
                `[E2E] Register admin return status ${response.status()}:`,
                await response.text()
            );
        }
    } catch (err) {
        console.error('[E2E] Gagal register admin:', err);
    }
}

// ==========================================
// HELPER: LOGIN SEBAGAI ADMIN E2E
// ==========================================
// Dipanggil di `beforeEach` test yang butuh autentikasi.
//
// Flow:
//   1. Buka /login
//   2. Tunggu form siap
//   3. Isi NIP + password
//   4. Klik Masuk
//   5. Tunggu redirect ke /dashboard
//
// Setelah helper ini, `page` sudah punya token di localStorage,
// sehingga `apiClient` akan auto-attach di request berikutnya.
export async function loginAsAdmin(page: Page): Promise<void> {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    // Tunggu form login muncul
    await expect(
        page.getByRole('heading', { name: /Masuk ke Akun Anda/i })
    ).toBeVisible({ timeout: 15_000 });

    // Isi NIP
    const nipInput = page
        .locator('input#nip, input[autocomplete="username"], input[name="nip"]')
        .first();
    await expect(nipInput).toBeVisible({ timeout: 10_000 });
    await nipInput.fill(E2E_NIP);

    // Isi Password
    const passwordInput = page
        .locator('input#password, input[type="password"]')
        .first();
    await expect(passwordInput).toBeVisible({ timeout: 10_000 });
    await passwordInput.fill(E2E_PASSWORD);

    // Klik tombol Masuk
    const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
    await expect(btnMasuk).toBeEnabled({ timeout: 5_000 });
    await btnMasuk.click({ force: true });

    // Tunggu redirect ke /dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });

    // Beri jeda singkat agar token tersimpan sempurna
    await page.waitForTimeout(500);
}

// ==========================================
// HELPER: LOGOUT
// ==========================================
// Klik tombol Keluar di topbar + konfirmasi.
// Dipakai untuk test scenario logout (kalau ada).
export async function logout(page: Page): Promise<void> {
    // Pastikan di halaman yang punya topbar
    const btnKeluar = page.getByRole('button', { name: /Keluar/i });
    await expect(btnKeluar).toBeVisible({ timeout: 10_000 });
    await btnKeluar.click({ force: true });

    // Tunggu dialog konfirmasi
    await expect(
        page.getByText('Keluar dari Aplikasi')
    ).toBeVisible({ timeout: 10_000 });

    // Klik tombol konfirmasi (Ya / OK / Lanjut)
    const btnKonfirmasi = page.getByRole('button', {
        name: /^(Ya|OK|Lanjut|Konfirmasi)/i
    });
    await expect(btnKonfirmasi).toBeVisible({ timeout: 5_000 });
    await btnKonfirmasi.click({ force: true });

    // Tunggu redirect ke /login
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
}

// ==========================================
// HELPER: CLEAR SESSION
// ==========================================
// Bersihkan localStorage + cookie — dipakai di `beforeEach`
// supaya test tidak saling terpengaruh.
export async function clearSession(page: Page): Promise<void> {
    await page.goto('about:blank');
    await page.evaluate(() => {
        try {
            localStorage.clear();
            sessionStorage.clear();
        } catch {
            // abaikan — di beberapa environment localStorage bisa diblokir
        }
    });
}