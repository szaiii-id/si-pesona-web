import { test, expect, type Page } from '@playwright/test';
import { E2E_NIP, E2E_PASSWORD, clearSession } from './helpers';

// ==========================================
// KONSTANTA TIMEOUT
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
        page
            .locator('input#nip, input[name="nip"], input[autocomplete="username"]')
            .first()
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page.waitForTimeout(300);
}

// ==========================================
// HELPER — LOGIN DENGAN RESPONSE WAIT
// ==========================================
async function login(
    page: Page,
    nip: string = E2E_NIP,
    password: string = E2E_PASSWORD
): Promise<{ status: number }> {
    const nipInput = page
        .locator('input#nip, input[name="nip"], input[autocomplete="username"]')
        .first();
    const passwordInput = page
        .locator('input#password, input[type="password"]')
        .first();

    await nipInput.fill(nip);
    await passwordInput.fill(password);

    const responsePromise = page.waitForResponse(
        (res) =>
            res.url().includes('/auth/login') &&
            res.request().method() === 'POST',
        { timeout: TIMEOUT_HYDRATION }
    );

    const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
    await expect(btnMasuk).toBeEnabled({ timeout: TIMEOUT_HYDRATION });
    await btnMasuk.click();

    const response = await responsePromise;
    return { status: response.status() };
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Authentication', () => {

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
    });

    // =========================================
    // 1. LANDING PAGE
    // =========================================
    test('Landing page tampil dan punya tombol Masuk', async ({ page }) => {
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await waitForLandingPage(page);

        await expect(
            page.getByRole('heading', { name: 'SI-PESONA' })
        ).toBeVisible();

        const btnMasuk = page.getByRole('link', { name: /Masuk ke Aplikasi|Login/i });
        await expect(btnMasuk).toBeVisible();

        await btnMasuk.click();
        await expect(page).toHaveURL(/\/login/, { timeout: TIMEOUT_HYDRATION });
    });

    // =========================================
    // 2. AUTH GUARD
    // =========================================
    test('Guard: /dashboard tanpa login harus redirect ke /login', async ({ page }) => {
        await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
        await page.waitForURL(/\/login/, { timeout: TIMEOUT_HYDRATION });
    });

    test('Guard: /master-golongan tanpa login harus redirect ke /login', async ({ page }) => {
        await page.goto('/master-golongan', { waitUntil: 'domcontentloaded' });
        await page.waitForURL(/\/login/, { timeout: TIMEOUT_HYDRATION });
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
        await expect(btnMasuk).toBeEnabled({ timeout: TIMEOUT_HYDRATION });
    });

    // =========================================
    // 4. LOGIN GAGAL
    // =========================================
    test('Login dengan password salah → error merah muncul', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        const { status } = await login(page, E2E_NIP, 'password-salah-sekali');
        expect(status).toBe(401);

        const errorLocator = page
            .locator('.bg-red-50 p, p.text-red-700, .text-red-700')
            .first();
        await expect(errorLocator).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        await expect(page).toHaveURL(/\/login/);
    });

    test('Login dengan NIP tidak terdaftar → error', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        const { status } = await login(page, '999999999999999999', 'password-apapun');
        expect(status).toBe(401);

        const errorLocator = page
            .locator('.bg-red-50 p, p.text-red-700, .text-red-700')
            .first();
        await expect(errorLocator).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        await expect(page).toHaveURL(/\/login/);
    });

    // =========================================
    // 5. LOGIN SUKSES
    // =========================================
    test('Login sukses → redirect ke /dashboard (atau /change-password)', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        const { status } = await login(page);
        expect(status).toBe(200);

        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });
    });

    test('Login sukses → cookie jwt tersimpan', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        await login(page);
        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });

        const cookies = await page.context().cookies();
        const jwtCookie = cookies.find((c) => c.name === 'jwt');

        expect(jwtCookie).toBeDefined();
        expect(jwtCookie?.httpOnly).toBe(true);
        expect(jwtCookie?.value.length).toBeGreaterThan(20);
    });

    test('Login sukses → topbar menampilkan NIP user', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);

        await login(page);
        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });

        // Kalau must_change_password=true, kita di /change-password
        // dan tidak ada topbar. Skip test ini — atau ganti password dulu.
        const currentUrl = page.url();
        if (currentUrl.includes('/change-password')) {
            test.skip();
            return;
        }

        await page.waitForTimeout(500);

        await expect(page.getByText(E2E_NIP).first()).toBeVisible({
            timeout: TIMEOUT_HYDRATION
        });

        await expect(page.getByRole('button', { name: /Keluar/i })).toBeVisible({
            timeout: TIMEOUT_HYDRATION
        });
    });

    // =========================================
    // 6. AKSES HALAMAN TERPROTEKSI
    // =========================================
    test('Setelah login, akses /master-golongan berhasil', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });

        // Kalau di change-password, skip — tidak bisa akses menu
        if (page.url().includes('/change-password')) {
            test.skip();
            return;
        }

        await page.goto('/master-golongan', { waitUntil: 'domcontentloaded' });

        await expect(page).toHaveURL(/\/master-golongan/, {
            timeout: TIMEOUT_HYDRATION
        });
        await expect(
            page.getByRole('heading', { name: /Master Golongan/i })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });
    });

    // =========================================
    // 7. LOGOUT
    // =========================================
    test('Logout: klik Keluar → konfirmasi → redirect /login & cookie hilang', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });

        if (page.url().includes('/change-password')) {
            test.skip();
            return;
        }

        await page.waitForTimeout(500);

        await page
            .getByRole('button', { name: /Keluar/i })
            .click({ timeout: TIMEOUT_HYDRATION });

        await expect(
            page.getByText('Keluar dari Aplikasi')
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        const btnKonfirmasi = page.getByRole('button', {
            name: /^(Ya|OK|Lanjut|Konfirmasi)/i
        });
        await expect(btnKonfirmasi).toBeVisible({ timeout: TIMEOUT_HYDRATION });
        await btnKonfirmasi.click();

        await expect(page).toHaveURL(/\/login/, { timeout: TIMEOUT_HYDRATION });

        const cookies = await page.context().cookies();
        const jwtCookie = cookies.find((c) => c.name === 'jwt');
        expect(jwtCookie).toBeUndefined();
    });

    test('Logout: klik Batal → tetap di dashboard', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });

        if (page.url().includes('/change-password')) {
            test.skip();
            return;
        }

        await page.waitForTimeout(500);

        await page
            .getByRole('button', { name: /Keluar/i })
            .click({ timeout: TIMEOUT_HYDRATION });

        await expect(page.getByText('Keluar dari Aplikasi')).toBeVisible({
            timeout: TIMEOUT_HYDRATION
        });

        const btnBatal = page.getByRole('button', { name: /^Batal$/i });
        await expect(btnBatal).toBeVisible({ timeout: TIMEOUT_HYDRATION });
        await btnBatal.click();

        await expect(page).toHaveURL(/\/dashboard/, { timeout: TIMEOUT_HYDRATION });

        const cookies = await page.context().cookies();
        const jwtCookie = cookies.find((c) => c.name === 'jwt');
        expect(jwtCookie).toBeDefined();
    });

    // =========================================
    // 8. REFRESH PERSISTENCE
    // =========================================
    test('Session persist setelah refresh halaman', async ({ page }) => {
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await waitForLoginPage(page);
        await login(page);
        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });

        await page.reload({ waitUntil: 'domcontentloaded' });

        await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
            timeout: TIMEOUT_HYDRATION
        });

        const cookies = await page.context().cookies();
        const jwtCookie = cookies.find((c) => c.name === 'jwt');
        expect(jwtCookie).toBeDefined();
    });
});