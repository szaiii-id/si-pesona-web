import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — SELECT DROPDOWN AMAN (by index)
// ==========================================
async function selectOptionIfAvailable(
    page: Page,
    dropdownIndex: number,
    optionIndex: number
) {
    const select = page.locator('select').nth(dropdownIndex);

    await expect(select).toBeVisible({ timeout: TIMEOUT_MEDIUM });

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
// HELPER — SELECT DROPDOWN SATUAN KERJA (HIERARKI) ← BARU
// ==========================================
// Dropdown Satuan Kerja sekarang hierarki (dengan indentasi + alias).
// Pilih option pertama yang BUKAN placeholder (bukan "-- Pilih ... --").
async function selectFirstValidSatker(page: Page, dropdownIndex: number) {
    const select = page.locator('select').nth(dropdownIndex);
    await expect(select).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    try {
        await expect(select.locator('option')).not.toHaveCount(0, {
            timeout: 5_000,
        });
    } catch {
        return;
    }

    const options = select.locator('option');
    const count = await options.count();

    if (count <= 1) return; // cuma placeholder

    // Cari option pertama yang BUKAN placeholder (value != "0")
    for (let i = 1; i < count; i++) {
        const val = await options.nth(i).getAttribute('value');
        if (val && val !== '0') {
            await select.selectOption(val);
            return;
        }
    }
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
// HELPER — CARI ROW NON-AKTIF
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
// HELPER — CARI ROW AKTIF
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
// HELPER — GENERATE NIP UNIK (HANYA DIGIT)
// ==========================================
function generateUniqueNIP(prefix: number = 99): string {
    const timestamp = Date.now();           // 13 digit
    const random = Math.floor(Math.random() * 10_000)
        .toString()
        .padStart(4, '0');                  // 4 digit
    return `${prefix}${timestamp}${random}`; // 2 + 13 + 4 = 19 digit
}

// ==========================================
// HELPER — BUAT PEGAWAI UNTUK TEST RIWAYAT JABATAN
// ==========================================
// ⚠️ PENTING: Setelah refactor PegawaiForm.svelte,
//    NIP WAJIB diisi (ada di section "Data Pegawai",
//    BUKAN di dalam toggle "Bikin Akun Login").
//
// Struktur dropdown di form Tambah Pegawai (tanpa bikinAkun):
//  - Index 0: Status Pegawai
//  - Index 1: Golongan
//  - Index 2: Jabatan
//  - Index 3: Satuan Kerja (hierarki → pakai selectFirstValidSatker)
// ==========================================
async function createTestPegawai(page: Page, name: string): Promise<number> {
    await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    await expect(page.getByRole('heading', { name: /Data Pegawai/i })).toBeVisible({ timeout: TIMEOUT_HYDRATION });
    await openTambahPegawaiModal(page);

    // ─── Data Pegawai ───
    await page.getByPlaceholder('Nama lengkap').fill(name);

    // ✅ NIP WAJIB — generate unik (hanya digit)
    const nip = generateUniqueNIP();
    await page.getByPlaceholder('199001012020011001').fill(nip);

    await selectOptionIfAvailable(page, 0, 1); // Status Pegawai

    // ─── Riwayat Awal (Golongan) ───
    await selectOptionIfAvailable(page, 1, 1); // Golongan
    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(1).fill('2020-01-15'); // TMT Golongan
    await page.getByPlaceholder('800/SK-GOL/2026').fill('E2E-SK-GOL/2020');

    // ─── Riwayat Awal (Jabatan) ───
    await selectOptionIfAvailable(page, 2, 1); // Jabatan

    // ✅ Satker: pakai helper hierarki
    await selectFirstValidSatker(page, 3);

    await dateInputs.nth(2).fill('2020-01-15'); // TMT Jabatan
    await page.getByPlaceholder('800/SK-JAB/2026').fill('E2E-SK-JAB/2020');

    await page.waitForTimeout(500);

    // ─── Submit ───
    const status = await submitFormAndWaitResponse(page, '/pegawai', 'POST', 'Simpan Data');

    if (status !== 201) {
        const formError = await checkFormError(page);
        throw new Error(`Gagal buat pegawai — status ${status}: ${formError ?? '(no error)'}`);
    }

    await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

    // ─── Extract pegawai ID dari href link "Jabatan" ───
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
// HELPER — GENERATE NAMA UNIK
// ==========================================
function uniqueName(prefix: string): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10_000);
    return `[E2E] ${prefix} ${timestamp}-${random}`;
}

// ==========================================
// HELPER — SKIP KALAU DI /change-password
// ==========================================
async function skipIfChangePassword(page: Page): Promise<boolean> {
    return page.url().includes('/change-password');
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe.configure({ mode: 'serial' });
test.describe('E2E: Kepegawaian - Riwayat Jabatan', () => {

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);

        if (await skipIfChangePassword(page)) {
            test.skip();
            return;
        }
    });

    test.afterEach(async ({ page }) => {
        if (await skipIfChangePassword(page)) return;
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

        // ✅ Satker: pakai helper hierarki (index 1)
        await selectFirstValidSatker(page, 1);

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

        // Riwayat pertama (aktif)
        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectFirstValidSatker(page, 1);
        await page.locator('input[type="date"]').first().fill('2021-01-01');
        await page.getByText('Jadikan Riwayat Aktif').click();

        const status1 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status1).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // Riwayat kedua (aktif) → yang pertama jadi non-aktif
        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectFirstValidSatker(page, 1);
        await page.locator('input[type="date"]').first().fill('2022-06-01');
        await page.getByText('Jadikan Riwayat Aktif').click();

        const status2 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status2).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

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

        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectFirstValidSatker(page, 1);
        await page.locator('input[type="date"]').first().fill('2020-01-15');

        const status1 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status1).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        const rowNonAktif = await findRowNonAktif(page);
        if (!rowNonAktif) throw new Error('Row non-aktif tidak ditemukan');

        const btnEdit = rowNonAktif.getByRole('button', { name: 'Edit' });
        await expect(btnEdit).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await btnEdit.click();

        await expect(page.getByRole('heading', { name: 'Edit Riwayat Jabatan' })).toBeVisible({ timeout: TIMEOUT_MEDIUM });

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

        await page.getByRole('button', { name: /Tambah Riwayat/i }).click();
        await selectOptionIfAvailable(page, 0, 1);
        await selectFirstValidSatker(page, 1);
        await page.locator('input[type="date"]').first().fill('2020-01-15');

        const status1 = await submitFormAndWaitResponse(page, '/riwayat-jabatan', 'POST');
        expect(status1).toBe(201);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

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

        await selectOptionIfAvailable(page, 0, 1);

        const btnSimpan = page.getByRole('button', { name: 'Simpan' });
        await expect(btnSimpan).toBeDisabled();

        await selectFirstValidSatker(page, 1);
        await expect(btnSimpan).toBeDisabled();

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

        const selectJabatan = page.locator('select').nth(0);
        await expect(selectJabatan.locator('option')).not.toHaveCount(0, {
            timeout: TIMEOUT_MEDIUM,
        });
        const jabatanOptions = await selectJabatan.locator('option').all();
        expect(jabatanOptions.length).toBeGreaterThan(1);

        const selectSatker = page.locator('select').nth(1);
        await expect(selectSatker.locator('option')).not.toHaveCount(0, {
            timeout: TIMEOUT_MEDIUM,
        });
        const satkerOptions = await selectSatker.locator('option').all();
        expect(satkerOptions.length).toBeGreaterThan(1);
    });
});