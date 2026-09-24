import { test, expect, type Page } from '@playwright/test';
import { ensureE2EAdmin, loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — SELECT DROPDOWN AMAN
// ==========================================
async function selectOptionIfAvailable(
    page: Page,
    dropdownIndex: number,
    optionIndex: number
) {
    const select = page.locator('select').nth(dropdownIndex);

    // ✅ FIX: Tunggu dropdown muncul dulu
    await expect(select).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    // ✅ FIX: Tunggu opsi ter-load (maks 5 detik), kalau tetap kosong skip
    try {
        await expect(select.locator('option')).not.toHaveCount(0, {
            timeout: 5_000,
        });
    } catch {
        return;
    }

    const count = await select.locator('option').count();
    if (count <= optionIndex) return;
    await select.selectOption({ index: optionIndex });
}

// ==========================================
// HELPER — CEK ERROR DI DALAM MODAL
// ==========================================
async function checkFormError(page: Page): Promise<string | null> {
    const modal = page.getByRole('dialog');
    if (!(await modal.isVisible().catch(() => false))) return null;

    const errorLocator = modal.locator(
        'p.text-red-700, p.text-red-600, p.text-red-500, [role="alert"], .error-message'
    );
    const count = await errorLocator.count();
    if (count === 0) return null;

    const text = await errorLocator.first().textContent();
    return text?.trim() ?? '(error tanpa pesan)';
}

// ==========================================
// HELPER — SUBMIT FORM + TUNGGU RESPONSE
// ==========================================
async function submitFormAndWaitResponse(
    page: Page,
    endpoint: string,
    method: 'POST' | 'PUT' | 'DELETE',
    buttonName: string | RegExp = 'Simpan'
): Promise<number> {
    // ✅ FIX: Naikkan timeout di CI (backend lebih lambat)
    const timeout = process.env.CI ? 30_000 : TIMEOUT_MEDIUM;

    const responsePromise = page.waitForResponse(
        (res) => res.url().includes(endpoint) && res.request().method() === method,
        { timeout }
    );

    await page.getByRole('button', { name: buttonName }).click({ force: true });
    const response = await responsePromise;

    return response.status();
}

// ==========================================
// HELPER — BUKA MODAL TAMBAH PEGAWAI
// ==========================================
async function openTambahPegawaiModal(page: Page) {
    const MAX_ATTEMPTS = 5;
    const btnTambah = page.getByRole('button', { name: /Tambah Pegawai/i });
    const headingModal = page.getByRole('heading', { name: 'Tambah Pegawai' });

    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        if (await headingModal.isVisible().catch(() => false)) return;
        await btnTambah.click({ force: true }).catch(() => {});
        await page.waitForTimeout(500);
        if (await headingModal.isVisible().catch(() => false)) return;
        await page.waitForTimeout(1000);
    }
    throw new Error(`Modal "Tambah Pegawai" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`);
}

// ==========================================
// HELPER — FORMAT TANGGAL FLEKSIBEL
// ==========================================
function dateRegex(isoDate: string): RegExp {
    const [y, m, d] = isoDate.split('-');
    const day = String(Number(d));
    const monthNum = String(Number(m));
    const monthNames = [
        'jan', 'feb', 'mar', 'apr', 'mei', 'jun',
        'jul', 'agu', 'sep', 'okt', 'nov', 'des'
    ];
    const monthId = monthNames[Number(m) - 1];
    return new RegExp(
        `${y}-${m}-${d}|` +
        `${d}[/\\-.]${m}[/\\-.]${y}|` +
        `${day}[/\\-.]${monthNum}[/\\-.]${y}|` +
        `${day}\\s+${monthId}\\w*\\s+${y}`,
        'i'
    );
}

// ==========================================
// HELPER — CARI ROW NON-AKTIF (via tombol Hapus ENABLED)
// ==========================================
async function findRowNonAktif(page: Page) {
    const allRows = page.locator('table tbody tr');
    const count = await allRows.count();
    for (let i = 0; i < count; i++) {
        const row = allRows.nth(i);
        const btnHapus = row.getByRole('button', { name: /^Hapus$/ });
        if (!(await btnHapus.isVisible().catch(() => false))) continue;
        const isDisabled = await btnHapus.isDisabled().catch(() => true);
        if (!isDisabled) return row;
    }
    return null;
}

// ==========================================
// HELPER — CARI ROW AKTIF (via tombol Hapus DISABLED)
// ==========================================
async function findRowAktif(page: Page) {
    const allRows = page.locator('table tbody tr');
    const count = await allRows.count();
    for (let i = 0; i < count; i++) {
        const row = allRows.nth(i);
        const btnHapus = row.getByRole('button', { name: /^Hapus$/ });
        if (!(await btnHapus.isVisible().catch(() => false))) continue;
        const isDisabled = await btnHapus.isDisabled().catch(() => false);
        if (isDisabled) return row;
    }
    return null;
}

// ==========================================
// HELPER — HITUNG JUMLAH ROW AKTIF
// ==========================================
async function countRowsAktif(page: Page): Promise<number> {
    const allRows = page.locator('table tbody tr');
    const count = await allRows.count();
    let aktif = 0;
    for (let i = 0; i < count; i++) {
        const row = allRows.nth(i);
        const btnHapus = row.getByRole('button', { name: /^Hapus$/ });
        if (!(await btnHapus.isVisible().catch(() => false))) continue;
        const isDisabled = await btnHapus.isDisabled().catch(() => false);
        if (isDisabled) aktif++;
    }
    return aktif;
}

// ==========================================
// HELPER — BUAT PEGAWAI UNTUK TEST RIWAYAT JABATAN
// ==========================================
async function createTestPegawai(page: Page, name: string): Promise<number> {
    await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    await expect(page.getByRole('heading', { name: /Data Pegawai/i })).toBeVisible({ timeout: TIMEOUT_HYDRATION });
    await openTambahPegawaiModal(page);

    // --- Section 1: Data Pegawai ---
    await page.getByPlaceholder('Nama lengkap').fill(name);
    await selectOptionIfAvailable(page, 0, 1); // Status Pegawai

    // --- Section 3: Riwayat Golongan Awal ---
    await selectOptionIfAvailable(page, 1, 1); // Golongan
    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(1).fill('2020-01-15');
    await page.getByPlaceholder('800/SK-GOL/2026').fill('E2E-SK-GOL/2020');

    // --- Section 4: Riwayat Jabatan Awal ---
    await selectOptionIfAvailable(page, 2, 1); // Jabatan
    await selectOptionIfAvailable(page, 3, 1); // Satuan Kerja
    await dateInputs.nth(2).fill('2020-01-15');
    await page.getByPlaceholder('800/SK-JAB/2026').fill('E2E-SK-JAB/2020');

    await page.waitForTimeout(500);

    // Submit + tunggu response POST /pegawai
    const status = await submitFormAndWaitResponse(page, '/pegawai', 'POST', 'Simpan Data');

    if (status !== 201) {
        const formError = await checkFormError(page);
        throw new Error(`Gagal buat pegawai — status ${status}: ${formError ?? '(no error)'}`);
    }

    await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

    // Ambil ID pegawai dari tabel
    const row = page.locator('tr').filter({ hasText: name });
    const btnJabatan = row.getByRole('link', { name: /Jabatan/i });
    await expect(btnJabatan).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    const href = await btnJabatan.getAttribute('href');
    const match = href?.match(/\/pegawai\/(\d+)\//);

    if (!match) throw new Error(`Gagal extract pegawai ID dari href: ${href}`);
    return Number(match[1]);
}

// ==========================================
// HELPER — CLEANUP PEGAWAI [E2E] by PREFIX
// ==========================================
async function cleanupE2EPegawai(page: Page, namePrefix: string) {
    try {
        await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(800);

        for (let i = 0; i < 20; i++) {
            const firstRow = page
                .getByRole('row', { name: new RegExp(`\\[E2E\\] ${namePrefix}`, 'i') })
                .first();
            if (!(await firstRow.isVisible().catch(() => false))) break;

            const btnHapus = firstRow.getByRole('button', { name: /Hapus/i });
            if (!(await btnHapus.isVisible().catch(() => false))) break;
            await btnHapus.click({ force: true }).catch(() => {});
            await page.waitForTimeout(300);

            const btnKonfirmasi = page.getByRole('button', { name: 'Ya, Hapus Data' });
            if (await btnKonfirmasi.isVisible().catch(() => false)) {
                await btnKonfirmasi.click({ force: true }).catch(() => {});
            }
            await page.waitForTimeout(500);
        }
    } catch {
        // Abaikan error cleanup
    }
}

// ==========================================
// HELPER — GENERATE NAMA UNIK (untuk CI paralel)
// ✅ FIX: Date.now() saja bisa sama di 2 worker paralel
// ==========================================
function uniqueName(prefix: string): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10_000);
    return `[E2E] ${prefix} ${timestamp}-${random}`;
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe.configure({ mode: 'serial' });
test.describe('E2E: Kepegawaian - Riwayat Jabatan', () => {

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        await ensureE2EAdmin(page);
        await ctx.close();
    });

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);
    });

    test.afterEach(async ({ page }) => {
        await cleanupE2EPegawai(page, 'RJ');
    });

    // =========================================
    // 1. SMOKE
    // =========================================
    test('Halaman Riwayat Jabatan tampil dengan info pegawai', async ({ page }) => {
        const name = uniqueName('RJ Smoke');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1000);

        await expect(page.getByRole('heading', { name: 'Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await expect(
            page.getByText(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')).first()
        ).toBeVisible();
    });

    // =========================================
    // 2. HAPPY PATH — Tambah Riwayat Non-Aktif
    // =========================================
    test('User bisa tambah riwayat jabatan non-aktif (Happy Path)', async ({ page }) => {
        const name = uniqueName('RJ Add');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await expect(page.getByRole('heading', { name: 'Tambah Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await selectOptionIfAvailable(page, 0, 1); // Jabatan
        await selectOptionIfAvailable(page, 1, 1); // Satuan Kerja
        await page.locator('input[type="date"]').first().fill('2021-06-01');

        const status = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(page.getByText(dateRegex('2021-06-01')).first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    // =========================================
    // 3. STATE TRANSITION — Single Active
    // =========================================
    test('Tambah riwayat aktif → riwayat lama jadi non-aktif (Single Active)', async ({ page }) => {
        const name = uniqueName('RJ Active');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        // 1. Tambah riwayat aktif pertama
        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectOptionIfAvailable(page, 1, 1);
        await page.locator('input[type="date"]').first().fill('2021-01-01');
        await page.getByText('Jadikan Riwayat Aktif').click();

        const status1 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status1).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Tambah riwayat aktif kedua
        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectOptionIfAvailable(page, 1, 1);
        await page.locator('input[type="date"]').first().fill('2022-06-01');
        await page.getByText('Jadikan Riwayat Aktif').click();

        const status2 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status2).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // Hitung row aktif via tombol Hapus disabled
        await expect.poll(
            async () => countRowsAktif(page),
            { timeout: TIMEOUT_MEDIUM, intervals: [500, 1000, 2000] }
        ).toBe(1);
    });

    // =========================================
    // 4. HAPPY PATH — Edit Riwayat
    // =========================================
    test('User bisa edit riwayat jabatan (Happy Path)', async ({ page }) => {
        const name = uniqueName('RJ Edit');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        // 1. Tambah riwayat non-aktif
        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectOptionIfAvailable(page, 1, 1);
        await page.locator('input[type="date"]').first().fill('2020-01-15');

        const status1 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status1).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Cari row non-aktif & edit
        const rowNonAktif = await findRowNonAktif(page);
        if (!rowNonAktif) throw new Error('Row non-aktif tidak ditemukan');

        const btnEdit = rowNonAktif.getByRole('button', { name: 'Edit' });
        await expect(btnEdit).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await btnEdit.click();

        await expect(page.getByRole('heading', { name: 'Edit Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // 3. Ubah TMT & submit
        await page.locator('input[type="date"]').first().fill('2021-06-01');

        const status2 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'PUT');
        expect(status2).toBe(200);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await expect(page.getByText(dateRegex('2021-06-01')).first()).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    // =========================================
    // 5. HAPPY PATH — Hapus Riwayat Non-Aktif
    // =========================================
    test('Hapus riwayat jabatan non-aktif (Happy Path)', async ({ page }) => {
        const name = uniqueName('RJ Delete');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        const initialCount = await page.locator('table tbody tr').count();

        // 1. Tambah riwayat non-aktif
        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectOptionIfAvailable(page, 1, 1);
        await page.locator('input[type="date"]').first().fill('2020-01-15');

        const status1 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status1).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // 2. Cari row non-aktif & hapus
        const rowNonAktif = await findRowNonAktif(page);
        if (!rowNonAktif) throw new Error('Row non-aktif tidak ditemukan');

        const btnHapus = rowNonAktif.getByRole('button', { name: /^Hapus$/ });
        await expect(btnHapus).toBeEnabled({ timeout: TIMEOUT_MEDIUM });
        await btnHapus.click();

        await expect(page.getByText('Hapus Riwayat Jabatan')).toBeVisible();

        const deleteResponse = page.waitForResponse(
            (res) => res.url().includes('/riwayat-jabatan') && res.request().method() === 'DELETE',
            { timeout: TIMEOUT_MEDIUM }
        );

        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click();
        const response = await deleteResponse;
        expect(response.status()).toBe(200);

        await expect(page.locator('table tbody tr')).toHaveCount(initialCount, { timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 6. ERROR HANDLING — Cegah Hapus Riwayat Aktif
    // =========================================
    test('Cegah hapus riwayat aktif — tombol disabled (Error Handling)', async ({ page }) => {
        const name = uniqueName('RJ NoDelete');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        const rowAktif = await findRowAktif(page);
        if (!rowAktif) throw new Error('Row aktif tidak ditemukan');

        const btnHapus = rowAktif.getByRole('button', { name: /^Hapus$/ });
        await expect(btnHapus).toBeDisabled();
    });

    // =========================================
    // 7. USABILITY — Form Validation
    // =========================================
    test('Tombol Simpan disable jika form riwayat jabatan kosong (Usability)', async ({ page }) => {
        const name = uniqueName('RJ Validasi');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await expect(page.getByRole('heading', { name: 'Tambah Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const btnSimpan = page.getByRole('button', { name: 'Simpan' });
        await expect(btnSimpan).toBeDisabled();
    });

    // =========================================
    // 8. USABILITY — Validasi Sebagian Field
    // =========================================
    test('Tombol Simpan tetap disable jika hanya Jabatan terisi (Usability)', async ({ page }) => {
        const name = uniqueName('RJ Partial');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await expect(page.getByRole('heading', { name: 'Tambah Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Isi Jabatan saja
        await selectOptionIfAvailable(page, 0, 1);

        const btnSimpan = page.getByRole('button', { name: 'Simpan' });
        await expect(btnSimpan).toBeDisabled();

        // Isi Satker
        await selectOptionIfAvailable(page, 1, 1);
        await expect(btnSimpan).toBeDisabled();

        // Isi TMT → enable
        await page.locator('input[type="date"]').first().fill('2020-01-15');
        await expect(btnSimpan).toBeEnabled();
    });

    // =========================================
    // 9. ACCESSIBILITY — Modal Escape
    // =========================================
    test('Escape tidak menutup modal riwayat jabatan — tombol X tetap bisa (a11y)', async ({ page }) => {
        const name = uniqueName('RJ a11y');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await expect(page.getByRole('heading', { name: 'Tambah Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await page.keyboard.press('Escape');
        await expect(page.getByRole('heading', { name: 'Tambah Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_SHORT });

        await page.getByRole('button', { name: 'Tutup modal' }).click();
        await expect(page.getByRole('heading', { name: 'Tambah Riwayat Jabatan' })).toBeHidden({ timeout: TIMEOUT_SHORT });
    });

    // =========================================
    // 10. NAVIGASI — Klik menu "Pegawai" di sidebar
    // =========================================
    test('Klik menu "Pegawai" di sidebar kembali ke halaman list (Navigation)', async ({ page }) => {
        const name = uniqueName('RJ Navigasi');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        const linkPegawai = page.locator('aside a[href="/pegawai"]');
        await expect(linkPegawai).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await linkPegawai.click();

        await expect(page).toHaveURL(/\/pegawai$/, { timeout: TIMEOUT_MEDIUM });
        await expect(page.getByRole('heading', { name: /Data Pegawai/i })).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 11. HAPPY PATH — Dropdown Satker Terisi
    // =========================================
    test('Dropdown Satuan Kerja terisi dengan data master (Happy Path)', async ({ page }) => {
        const name = uniqueName('RJ Dropdown');
        const pegawaiID = await createTestPegawai(page, name);

        await page.goto(`/pegawai/${pegawaiID}/riwayat-jabatan`);
        await page.waitForTimeout(1000);

        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await expect(page.getByRole('heading', { name: 'Tambah Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Dropdown Jabatan (nth(0))
        const selectJabatan = page.locator('select').nth(0);
        // ✅ FIX: Tunggu opsi ter-load sebelum count
        await expect(selectJabatan.locator('option')).not.toHaveCount(0, {
            timeout: TIMEOUT_MEDIUM,
        });
        const jabatanOptions = await selectJabatan.locator('option').all();
        expect(jabatanOptions.length).toBeGreaterThan(1);

        // Dropdown Satker (nth(1))
        const selectSatker = page.locator('select').nth(1);
        // ✅ FIX: Tunggu opsi ter-load sebelum count
        await expect(selectSatker.locator('option')).not.toHaveCount(0, {
            timeout: TIMEOUT_MEDIUM,
        });
        const satkerOptions = await selectSatker.locator('option').all();
        expect(satkerOptions.length).toBeGreaterThan(1);
    });
});