import { test, expect, type Page } from '@playwright/test';
import {
    ensureE2EAdmin,
    clearSession,
    E2E_NIP,
    E2E_PASSWORD
} from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN INTERAKTIF
// ==========================================
async function waitForLandingPage(page: Page) {
    await expect(
        page.getByRole('heading', { name: 'SI-PESONA' })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page
        .locator('body')
        .click({ position: { x: 5, y: 5 }, force: true })
        .catch(() => {});

    await page.waitForTimeout(500);
}

async function waitForLoginPage(page: Page) {
    await expect(
        page.getByRole('heading', { name: /Masuk ke Akun Anda/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await expect(
        page.getByPlaceholder(/NIP|Masukkan NIP/i)
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page.waitForTimeout(300);
}

// ==========================================
// HELPER — LOGIN (lokal untuk test ini)
// ==========================================
async function login(
    page: Page,
    nip: string = E2E_NIP,
    password: string = E2E_PASSWORD
) {
    const nipInput = page
        .locator('input#nip, input[name="nip"], input[autocomplete="username"]')
        .first();
    const passwordInput = page
        .locator('input#password, input[type="password"]')
        .first();

    await nipInput.fill(nip);
    await passwordInput.fill(password);

    await page.getByRole('button', { name: /^Masuk$/i }).click({ force: true });
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Authentication', () => {

    test.beforeAll(async ({ browser }) => {
        // Setup admin E2E via API (sekali per test suite)
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        await ensureE2EAdmin(page);
        await ctx.close();
    });

    test.beforeEach(async ({ page }) => {
        // Bersihkan session sebelum tiap test
        await clearSession(page);
    });

    // =========================================
    // 1. LANDING PAGE
    // =========================================
    test('Landing page tampil dan punya tombol Masuk', async ({ page }) => {
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await waitForLandingPage(page);

        // Cek heading SI-PESONA
        await expect(
            page.getByRole('heading', { name: 'SI-PESONA' })
        ).toBeVisible();

        // Cek tombol "Masuk ke Aplikasi"
        const btnMasuk = page.getByRole('link', { name: /Masuk ke Aplikasi|Login/i });
        await expect(btnMasuk).toBeVisible();

        // Klik → harus ke /login
        await btnMasuk.click();
        await expect(page).toHaveURL(/\/login/, { timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 2. AUTH GUARD — Redirect ke /login
    // =========================================
    test('Guard: /dashboard tanpa login harus redirect ke /login', async ({ page }) => {
        await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });

        await expect(page).toHaveURL(/\/login/, { timeout: TIMEOUT_MEDIUM });
    });

    test('Guard: /master-golongan tanpa login harus redirect ke /login', async ({ page }) => {
        await page.goto('/master-golongan', { waitUntil: 'domcontentloaded' });

        await expect(page).toHaveURL(/\/login/, { timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 3. FORM VALIDATION
    // =========================================
    test('Form login: tombol disabled kalau kosong', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
        await expect(btnMasuk).toBeDisabled();
    });

    test('Form login: tombol tetap disabled kalau password < 8 char', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        const nipInput = page.locator('input#nip, input[autocomplete="username"]').first();
        const passwordInput = page.locator('input#password, input[type="password"]').first();

        await nipInput.fill(E2E_NIP);
        await passwordInput.fill('123');

        const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
        await expect(btnMasuk).toBeDisabled();

        // Cek hint "minimal 8 karakter"
        await expect(page.getByText(/minimal 8 karakter/i)).toBeVisible();
    });

    test('Form login: tombol aktif kalau NIP + password valid', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        const nipInput = page.locator('input#nip, input[autocomplete="username"]').first();
        const passwordInput = page.locator('input#password, input[type="password"]').first();

        await nipInput.fill(E2E_NIP);
        await passwordInput.fill(E2E_PASSWORD);

        const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
        await expect(btnMasuk).toBeEnabled();
    });

    // =========================================
    // 4. LOGIN GAGAL
    // =========================================
    test('Login dengan password salah → error merah muncul', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        await login(page, E2E_NIP, 'password-salah-sekali');

        const errorLocator = page
            .locator('.bg-red-50 p, p.text-red-700, .text-red-700')
            .first();
        await expect(errorLocator).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await expect(page).toHaveURL(/\/login/);
    });

    test('Login dengan NIP tidak terdaftar → error', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        await login(page, '999999999999999999', 'password-apapun');

        const errorLocator = page
            .locator('.bg-red-50 p, p.text-red-700, .text-red-700')
            .first();
        await expect(errorLocator).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await expect(page).toHaveURL(/\/login/);
    });

    // =========================================
    // 5. LOGIN SUKSES
    // =========================================
    test('Login sukses → redirect ke /dashboard & token tersimpan', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        await login(page);

        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_MEDIUM });

        const token = await page.evaluate(() => localStorage.getItem('si_pesona_token'));
        expect(token).toBeTruthy();
        expect(token?.length).toBeGreaterThan(20);

        const userRaw = await page.evaluate(() => localStorage.getItem('si_pesona_user'));
        expect(userRaw).toBeTruthy();

        const user = JSON.parse(userRaw!);
        expect(user.nip).toBe(E2E_NIP);
        expect(user.role).toBe('admin');
    });

    test('Login sukses → topbar menampilkan NIP user', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        await login(page);

        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_MEDIUM });
        await page.waitForTimeout(500);

        await expect(page.getByText(E2E_NIP).first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM
        });

        await expect(page.getByRole('button', { name: /Keluar/i })).toBeVisible();
    });

    // =========================================
    // 6. AKSES HALAMAN TERPROTEKSI SETELAH LOGIN
    // =========================================
    test('Setelah login, akses /master-golongan berhasil', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_MEDIUM });

        await page.goto('/master-golongan', { waitUntil: 'domcontentloaded' });

        await expect(page).toHaveURL(/\/master-golongan/, { timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByRole('heading', { name: /Master Golongan/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. LOGOUT
    // =========================================
    test('Logout: klik Keluar → konfirmasi → redirect /login & token hilang', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_MEDIUM });
        await page.waitForTimeout(500);

        await page.getByRole('button', { name: /Keluar/i }).click();

        await expect(
            page.getByText('Keluar dari Aplikasi')
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const btnKonfirmasi = page.getByRole('button', {
            name: /^(Ya|OK|Lanjut|Konfirmasi)/i
        });
        await expect(btnKonfirmasi).toBeVisible();
        await btnKonfirmasi.click();

        await expect(page).toHaveURL(/\/login/, { timeout: TIMEOUT_MEDIUM });

        const token = await page.evaluate(() => localStorage.getItem('si_pesona_token'));
        expect(token).toBeNull();
    });

    test('Logout: klik Batal → tetap di dashboard', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_MEDIUM });
        await page.waitForTimeout(500);

        await page.getByRole('button', { name: /Keluar/i }).click();

        await expect(page.getByText('Keluar dari Aplikasi')).toBeVisible({
            timeout: TIMEOUT_MEDIUM
        });

        const btnBatal = page.getByRole('button', { name: /^Batal$/i });
        await expect(btnBatal).toBeVisible();
        await btnBatal.click();

        await expect(page).toHaveURL(/\/dashboard/);

        const token = await page.evaluate(() => localStorage.getItem('si_pesona_token'));
        expect(token).toBeTruthy();
    });

    // =========================================
    // 8. REFRESH PERSISTENCE
    // =========================================
    test('Session persist setelah refresh halaman', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_MEDIUM });

        await page.reload({ waitUntil: 'domcontentloaded' });

        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_MEDIUM });

        const token = await page.evaluate(() => localStorage.getItem('si_pesona_token'));
        expect(token).toBeTruthy();
    });
});