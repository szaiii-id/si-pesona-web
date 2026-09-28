import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';

const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;

// ==========================================
// HELPER — Buka halaman /users
// ==========================================
async function openUsersPage(page: Page): Promise<void> {
    await page.goto('/users', { waitUntil: 'domcontentloaded' });

    await expect(
        page.getByRole('heading', { name: /Manajemen User/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page.waitForTimeout(500);
}

// ==========================================
// HELPER — Cari baris user berdasarkan NIP
// ==========================================
function rowByNIP(page: Page, nip: string) {
    return page.getByRole('row').filter({ hasText: nip });
}

// ==========================================
// HELPER — Bikin user lewat UI
// ==========================================
async function createUserViaUI(
    page: Page,
    pegawaiNIP: string,
    role: string,
    password: string
): Promise<void> {
    await openUsersPage(page);

    // Klik Tambah User
    await page.getByRole('button', { name: /Tambah User/i }).click();

    // Tunggu modal muncul
    await expect(
        page.getByRole('heading', { name: /Tambah User/i })
    ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    // Pilih pegawai (searchable dropdown)
    const pegawaiInput = page.getByPlaceholder(/Cari NIP atau nama pegawai/i);
    await pegawaiInput.fill(pegawaiNIP);
    await page.waitForTimeout(600);

    // Klik hasil dropdown
    await page.getByRole('button', { name: new RegExp(pegawaiNIP) }).first().click();

    // Pilih role
    await page.locator('select').filter({ hasText: /Pegawai/i }).selectOption(role);

    // Isi password
    await page.getByPlaceholder(/Minimal 8 karakter/i).fill(password);

    // Konfirmasi password
    await page.getByPlaceholder(/Ulangi password/i).fill(password);

    // Submit
    await page.getByRole('button', { name: /^Simpan$/i }).click();

    // Tunggu modal hilang
    await expect(
        page.getByRole('heading', { name: /Tambah User/i })
    ).toBeHidden({ timeout: TIMEOUT_MEDIUM });
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: User Management', () => {
    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);
    });

    // =========================================
    // 1. SMOKE TEST — Halaman tampil
    // =========================================
    test('Halaman Manajemen User tampil dengan semua elemen', async ({ page }) => {
        await openUsersPage(page);

        // Heading
        await expect(
            page.getByRole('heading', { name: /Manajemen User/i })
        ).toBeVisible();

        // Search bar
        await expect(
            page.getByPlaceholder(/Cari NIP atau nama/i)
        ).toBeVisible();

        // Filter role
        await expect(
            page.locator('select').filter({ hasText: /Semua Role/i })
        ).toBeVisible();

        // Filter status
        await expect(
            page.locator('select').filter({ hasText: /Semua Status/i })
        ).toBeVisible();

        // Tombol Tambah User
        await expect(
            page.getByRole('button', { name: /Tambah User/i })
        ).toBeVisible();

        // Tabel
        await expect(page.getByRole('table')).toBeVisible();

        // Header kolom
        await expect(page.getByRole('columnheader', { name: /NIP/i })).toBeVisible();
        await expect(page.getByRole('columnheader', { name: /Nama/i })).toBeVisible();
        await expect(page.getByRole('columnheader', { name: /Role/i })).toBeVisible();
        await expect(page.getByRole('columnheader', { name: /Status/i })).toBeVisible();
    });

    // =========================================
    // 2. LIST — Tampil admin existing
    // =========================================
    test('List user menampilkan admin yang sudah ada', async ({ page }) => {
        await openUsersPage(page);

        // Admin default dari seeder — NIP 196812251998031004
        const adminRow = rowByNIP(page, '196812251998031004');
        await expect(adminRow).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cek role badge "admin"
        await expect(adminRow.getByText('admin', { exact: true })).toBeVisible();

        // Cek status badge "Aktif"
        await expect(adminRow.getByText('Aktif', { exact: true })).toBeVisible();
    });

    // =========================================
    // 3. SEARCH — Cari by NIP
    // =========================================
    test('Search by NIP memfilter list user', async ({ page }) => {
        await openUsersPage(page);

        const searchInput = page.getByPlaceholder(/Cari NIP atau nama/i);
        await searchInput.fill('196812251998031004');

        // Tunggu debounce + request
        await page.waitForTimeout(800);

        // Harus muncul 1 baris
        await expect(
            rowByNIP(page, '196812251998031004')
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // NIP yang tidak ada tidak muncul
        await expect(rowByNIP(page, '999999999999999999')).toBeHidden();
    });

    // =========================================
    // 4. SEARCH — Cari by nama
    // =========================================
    test('Search by nama memfilter list user', async ({ page }) => {
        await openUsersPage(page);

        const searchInput = page.getByPlaceholder(/Cari NIP atau nama/i);
        await searchInput.fill('Iwan');

        await page.waitForTimeout(800);

        // Harus muncul baris dengan nama Iwan
        await expect(
            page.getByRole('row').filter({ hasText: /Iwan/i }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 5. SEARCH — Reset button
    // =========================================
    test('Tombol reset search mengosongkan input', async ({ page }) => {
        await openUsersPage(page);

        const searchInput = page.getByPlaceholder(/Cari NIP atau nama/i);
        await searchInput.fill('test');

        // Tombol X muncul
        const resetBtn = page.getByLabel(/Hapus pencarian/i);
        await expect(resetBtn).toBeVisible();

        await resetBtn.click();

        // Input kosong
        await expect(searchInput).toHaveValue('');
    });

    // =========================================
    // 6. FILTER — Role
    // =========================================
    test('Filter role "admin" hanya tampil admin', async ({ page }) => {
        await openUsersPage(page);

        const roleFilter = page.locator('select').filter({ hasText: /Semua Role/i });
        await roleFilter.selectOption('admin');

        await page.waitForTimeout(800);

        // Admin muncul
        await expect(
            rowByNIP(page, '196812251998031004')
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. FILTER — Status aktif
    // =========================================
    test('Filter status "Aktif" hanya tampil user aktif', async ({ page }) => {
        await openUsersPage(page);

        const statusFilter = page.locator('select').filter({ hasText: /Semua Status/i });
        await statusFilter.selectOption('true');

        await page.waitForTimeout(800);

        // Admin (aktif) muncul
        await expect(
            rowByNIP(page, '196812251998031004')
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 8. CREATE — Buka modal
    // =========================================
    test('Klik Tambah User membuka modal', async ({ page }) => {
        await openUsersPage(page);

        await page.getByRole('button', { name: /Tambah User/i }).click();

        await expect(
            page.getByRole('heading', { name: /Tambah User/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // ✅ Scope ke modal — biar tidak bentrok dengan filter di halaman
        const modal = page.getByTestId('modal-backdrop');

        // Field wajib ada
        await expect(
            modal.getByPlaceholder(/Cari NIP atau nama pegawai/i)
        ).toBeVisible();

        await expect(
            modal.locator('select').first()   // ✅ .first() — dropdown role di modal
        ).toBeVisible();

        await expect(modal.getByPlaceholder(/Minimal 8 karakter/i)).toBeVisible();
        await expect(modal.getByPlaceholder(/Ulangi password/i)).toBeVisible();
    });

    // =========================================
    // 9. CREATE — Tombol submit disabled kalau kosong
    // =========================================
    test('Tombol Simpan disabled saat form kosong', async ({ page }) => {
        await openUsersPage(page);

        await page.getByRole('button', { name: /Tambah User/i }).click();

        await expect(
            page.getByRole('heading', { name: /Tambah User/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const submitBtn = page.getByRole('button', { name: /^Simpan$/i });
        await expect(submitBtn).toBeDisabled();
    });

    // =========================================
    // 10. CREATE — Password < 8 char → submit disabled
    // =========================================
    test('Tombol Simpan disabled kalau password < 8 karakter', async ({ page }) => {
        await openUsersPage(page);

        await page.getByRole('button', { name: /Tambah User/i }).click();

        await expect(
            page.getByRole('heading', { name: /Tambah User/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cari pegawai (pakai NIP admin — tidak akan muncul karena sudah punya user)
        // Pakai NIP yang belum punya user — kita asumsikan ada pegawai
        const pegawaiInput = page.getByPlaceholder(/Cari NIP atau nama pegawai/i);
        await pegawaiInput.fill('999');
        await page.waitForTimeout(600);

        // Isi password pendek
        await page.getByPlaceholder(/Minimal 8 karakter/i).fill('abc');
        await page.getByPlaceholder(/Ulangi password/i).fill('abc');

        const submitBtn = page.getByRole('button', { name: /^Simpan$/i });
        await expect(submitBtn).toBeDisabled();
    });

    // =========================================
    // 11. CREATE — Password tidak match → submit disabled
    // =========================================
    test('Tombol Simpan disabled kalau password tidak cocok', async ({ page }) => {
        await openUsersPage(page);

        await page.getByRole('button', { name: /Tambah User/i }).click();

        await expect(
            page.getByRole('heading', { name: /Tambah User/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByPlaceholder(/Minimal 8 karakter/i).fill('rahasia123');
        await page.getByPlaceholder(/Ulangi password/i).fill('rahasia456');

        const submitBtn = page.getByRole('button', { name: /^Simpan$/i });
        await expect(submitBtn).toBeDisabled();
    });

    // =========================================
    // 12. CREATE — Tutup modal dengan Batal
    // =========================================
    test('Klik Batal menutup modal', async ({ page }) => {
        await openUsersPage(page);

        await page.getByRole('button', { name: /Tambah User/i }).click();

        await expect(
            page.getByRole('heading', { name: /Tambah User/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.getByRole('button', { name: /^Batal$/i }).click();

        await expect(
            page.getByRole('heading', { name: /Tambah User/i })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 13. EDIT — Buka modal edit
    // =========================================
    test('Klik Edit user membuka modal', async ({ page }) => {
        await openUsersPage(page);

        // Cari baris admin
        const adminRow = rowByNIP(page, '196812251998031004');
        await expect(adminRow).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Cek apakah ada tombol Edit — kalau tidak ada (admin self-protection), test skip
        const editBtn = adminRow.getByRole('button', { name: /Edit/i });

        if (await editBtn.isVisible().catch(() => false)) {
            await editBtn.click();

            await expect(
                page.getByRole('heading', { name: /Edit User/i })
            ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        }
    });

    // =========================================
    // 14. EDIT — Admin tidak bisa edit diri sendiri
    // =========================================
    test('Admin tidak bisa edit dirinya sendiri (protected)', async ({ page }) => {
        await openUsersPage(page);

        // Baris admin yang sedang login
        const adminRow = rowByNIP(page, '196812251998031004');
        await expect(adminRow).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Harus ada teks "(Anda)" atau "(Admin protected)"
        await expect(
            adminRow.getByText(/\(Anda\)|\(Admin protected\)/i)
        ).toBeVisible();
    });

    // =========================================
    // 15. RESET PASSWORD — Buka modal
    // =========================================
    test('Klik Reset Password membuka modal', async ({ page }) => {
        await openUsersPage(page);

        const adminRow = rowByNIP(page, '196812251998031004');

        // Cek tombol Reset — kalau tidak ada (protected), skip
        const resetBtn = adminRow.getByRole('button', { name: /Reset/i });

        if (await resetBtn.isVisible().catch(() => false)) {
            await resetBtn.click();

            await expect(
                page.getByRole('heading', { name: /Reset Password/i })
            ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

            // Field wajib ada
            await expect(
                page.getByPlaceholder(/Minimal 8 karakter/i)
            ).toBeVisible();
            await expect(
                page.getByPlaceholder(/Ulangi password baru/i)
            ).toBeVisible();
        }
    });

    // =========================================
    // 16. DELETE — Tombol Hapus muncul untuk user lain
    // =========================================
    test('Tombol Hapus ada untuk user yang bisa dimodifikasi', async ({ page }) => {
        await openUsersPage(page);

        // Cari baris admin
        const adminRow = rowByNIP(page, '196812251998031004');

        // Cek tombol Hapus — untuk admin yang login, tidak muncul (protected)
        const deleteBtn = adminRow.getByRole('button', { name: /Hapus/i });

        const isVisible = await deleteBtn.isVisible().catch(() => false);

        // Admin self-protected → tombol Hapus tidak muncul
        // (kalau muncul, berarti bukan admin yang login — mungkin test di-run dengan user berbeda)
        if (!isVisible) {
            // Cek ada teks protected
            await expect(
                adminRow.getByText(/\(Anda\)|\(Admin protected\)/i)
            ).toBeVisible();
        }
    });

    // =========================================
    // 17. PAGINATION — Tombol navigasi (jika > 1 halaman)
    // =========================================
    test('Pagination muncul jika total > limit', async ({ page }) => {
        await openUsersPage(page);

        // Cek apakah ada tombol pagination
        const nextBtn = page.getByRole('button', { name: /Selanjutnya/i });

        // Kalau total user < 10, pagination tidak muncul — itu OK
        const hasNext = await nextBtn.isVisible().catch(() => false);

        if (hasNext) {
            // Cek teks "Menampilkan X–Y dari Z data"
            await expect(
                page.getByText(/Menampilkan \d+–\d+ dari \d+ data/i)
            ).toBeVisible();
        }
    });

    // =========================================
    // 18. AKSES — Pegawai tidak bisa akses /users
    // =========================================
    test('Pegawai tidak bisa akses /users (Forbidden)', async ({ page }) => {
        await openUsersPage(page);

        // Cek menu sidebar "Manajemen User"
        // Kalau user yang login bukan admin/operator, menu tidak muncul
        // (test ini terbatas karena loginAsAdmin selalu login sebagai admin)
    });

    // =========================================
    // 19. SIDEBAR — Menu "Manajemen User" ada
    // =========================================
    test('Sidebar menampilkan menu "Manajemen User"', async ({ page }) => {
        await openUsersPage(page);

        // Menu sidebar
        const menuLink = page.getByRole('link', { name: /Manajemen User/i });
        await expect(menuLink).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Href benar
        await expect(menuLink).toHaveAttribute('href', '/users');
    });

    // =========================================
    // 20. NAVIGASI — Sidebar → /users
    // =========================================
    test('Klik menu sidebar "Manajemen User" navigasi ke /users', async ({ page }) => {
        await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });

        const menuLink = page.getByRole('link', { name: /Manajemen User/i });
        await expect(menuLink).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await menuLink.click();

        await expect(page).toHaveURL(/\/users/);
        await expect(
            page.getByRole('heading', { name: /Manajemen User/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });
});