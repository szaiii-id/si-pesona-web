import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN INTERAKTIF
// ==========================================
async function waitForInteractivePage(page: Page) {
    await expect(
        page.getByRole('heading', { name: /Data Pegawai/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await expect(
        page.getByRole('button', { name: /Tambah Pegawai/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page.locator('body').click({ position: { x: 5, y: 5 }, force: true }).catch(() => {});
    await page.waitForTimeout(500);
}

// ==========================================
// HELPER — BUKA MODAL TAMBAH PEGAWAI
// ==========================================
async function openTambahModal(page: Page) {
    const MAX_ATTEMPTS = 5;
    const btnTambah = page.getByRole('button', { name: /Tambah Pegawai/i });
    const headingModal = page.getByRole('heading', { name: 'Tambah Pegawai' });

    await expect(btnTambah).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        if (await headingModal.isVisible().catch(() => false)) return;

        await btnTambah.click().catch(() => {});
        await page.waitForTimeout(500);

        if (await headingModal.isVisible().catch(() => false)) return;
        await page.waitForTimeout(1000);
    }

    throw new Error(
        `Modal "Tambah Pegawai" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`
    );
}


// ==========================================
// HELPER — SELECT DROPDOWN (GENERIK)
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
// HELPER — SELECT DROPDOWN SATUAN KERJA (HIERARKI) ← TAMBAH INI
// ==========================================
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

    if (count <= 1) return;

    for (let i = 1; i < count; i++) {
        const val = await options.nth(i).getAttribute('value');
        if (val && val !== '0') {
            await select.selectOption(val);
            return;
        }
    }
}

// ==========================================
// HELPER — ISI FORM PEGAWAI
// ==========================================
// ⚠️ CATATAN PENTING:
// Setelah refactor, field NIP ADA DI SECTION "Data Pegawai" (selalu visible),
// BUKAN di dalam toggle "Bikin Akun Login".
//
// Dropdown index:
//  - bikinAkun=false: Status(0), Golongan(1), Jabatan(2), Satker(3)
//  - bikinAkun=true:  Status(0), Role(1), Golongan(2), Jabatan(3), Satker(4)
//                     ↑ dropdown "Role" muncul → offset +1
// ==========================================
async function fillFormPegawai(
    page: Page,
    nama: string,
    options?: {
        bikinAkun?: boolean;
        nip?: string;
        password?: string;
        gelarDepan?: string;
        gelarBelakang?: string;
    }
) {
    await page.getByPlaceholder('Dr.').fill(options?.gelarDepan ?? '');
    await page.getByPlaceholder('Nama lengkap').fill(nama);
    await page.getByPlaceholder('M.Kom.').fill(options?.gelarBelakang ?? '');

    // NIP: SELALU diisi
    const nip = options?.nip ?? generateUniqueNIP();
    await page.getByPlaceholder('199001012020011001').fill(nip);

    await selectOptionIfAvailable(page, 0, 1); // Status Pegawai

    // Akun Login: opsional
    if (options?.bikinAkun) {
        await page.getByText('Bikin Akun Login', { exact: true }).click();

        const toggle = page.getByLabel(/Bikin Akun Login/i);
        await expect(toggle).toBeChecked({ timeout: 5_000 });
        await page.waitForTimeout(300);

        await page.getByPlaceholder('Minimal 8 karakter').fill(options.password ?? '');
    }

    const offset = options?.bikinAkun ? 1 : 0;

    await selectOptionIfAvailable(page, 1 + offset, 1); // Golongan

    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(1).fill('2020-01-15');
    await page.getByPlaceholder('800/SK-GOL/2026').fill('E2E-SK-GOL/2020');

    await selectOptionIfAvailable(page, 2 + offset, 1); // Jabatan

    await selectFirstValidSatker(page, 3 + offset);

    await dateInputs.nth(2).fill('2020-01-15');
    await page.getByPlaceholder('800/SK-JAB/2026').fill('E2E-SK-JAB/2020');

    await page.waitForTimeout(500);
}

// ==========================================
// HELPER — CEK ERROR DI DALAM MODAL
// ==========================================
async function checkFormError(page: Page): Promise<string | null> {
    const modal = page.getByRole('dialog');
    if (!(await modal.isVisible().catch(() => false))) return null;

    const errorLocator = modal.locator('div.bg-red-50 p.text-red-700');
    const count = await errorLocator.count();
    if (count === 0) return null;

    const text = await errorLocator.first().textContent();
    return text?.trim() ?? '(error tanpa pesan)';
}

// ==========================================
// HELPER — CLEANUP DATA [E2E]
// ==========================================
async function cleanupE2EData(page: Page) {
    try {
        await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(500);

        for (let i = 0; i < 10; i++) {
            const firstRow = page.getByRole('row', { name: /\[E2E\]/i }).first();
            if (!(await firstRow.isVisible().catch(() => false))) break;

            await firstRow.getByRole('button', { name: /Hapus/i })
                .click()
                .catch(() => {});
            await page.waitForTimeout(300);

            const btnKonfirmasi = page.getByRole('button', { name: 'Ya, Hapus Data' });
            if (await btnKonfirmasi.isVisible().catch(() => false)) {
                await btnKonfirmasi.click().catch(() => {});
            }
            await page.waitForTimeout(500);
        }
    } catch {
        // Abaikan error cleanup
    }
}

// ==========================================
// HELPER — GENERATE ID UNIK
// ==========================================
function generateUniqueId(): { timestamp: number; random: number; suffix: string } {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10_000);
    return {
        timestamp,
        random,
        suffix: `${timestamp}${random}`,
    };
}

// ==========================================
// HELPER — GENERATE NIP UNIK (HANYA DIGIT)
// ==========================================
// NIP harus:
// - Hanya digit 0-9 (DB constraint: check_nip_format)
// - Panjang 5-30 (validator BE)
// - Unik (untuk test create berulang)
//
// Format: <2 digit prefix><timestamp 13 digit><random 4 digit> = 19 digit
// Contoh: 9917300000000001234
function generateUniqueNIP(prefix: number = 99): string {
    const timestamp = Date.now();           // 13 digit
    const random = Math.floor(Math.random() * 10_000)
        .toString()
        .padStart(4, '0');                  // 4 digit
    return `${prefix}${timestamp}${random}`; // 2 + 13 + 4 = 19 digit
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
test.describe('E2E: Kepegawaian - Halaman Pegawai', () => {

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);

        if (await skipIfChangePassword(page)) {
            test.skip();
            return;
        }

        await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
        await waitForInteractivePage(page);
    });

    test.afterEach(async ({ page }) => {
        if (await skipIfChangePassword(page)) return;
        await cleanupE2EData(page);
    });

    // =========================================
    // 1. SMOKE
    // =========================================
    test('Halaman Pegawai tampil dengan tabel & tombol tambah', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Data Pegawai' })).toBeVisible();
        await expect(page.getByRole('button', { name: /Tambah Pegawai/i })).toBeVisible();
        await expect(page.getByRole('table')).toBeVisible();
    });

    // =========================================
    // 2. USABILITY
    // =========================================
    test('Tombol Simpan disable jika form kosong', async ({ page }) => {
        await openTambahModal(page);

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeDisabled();

        await page.getByPlaceholder('Nama lengkap').fill('[E2E] Test');
        await expect(btnSimpan).toBeDisabled();
    });

    test('Tombol Simpan tetap disabled walau sebagian field terisi', async ({ page }) => {
        await openTambahModal(page);

        await page.getByPlaceholder('Nama lengkap').fill('[E2E] Partial');

        const firstSelect = page.locator('select').first();
        await expect(firstSelect.locator('option')).not.toHaveCount(0, {
            timeout: TIMEOUT_MEDIUM,
        });
        await firstSelect.selectOption({ index: 1 });

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeDisabled();
    });

    // =========================================
    // 3. HAPPY PATH — Tambah Pegawai
    // =========================================
    test('User bisa menambah Pegawai tanpa akun (Happy Path)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Pegawai ${suffix}`;

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName);   // ← NIP diisi otomatis di dalam helper

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled({ timeout: TIMEOUT_MEDIUM });
        await btnSimpan.click();

        const formError = await checkFormError(page);
        if (formError) throw new Error(`Backend rejected: ${formError}`);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', {
                name: new RegExp(uniqueName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
            }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    test('User bisa menambah Pegawai + Bikin Akun Login (Happy Path)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Pegawai Akun ${suffix}`;
        const uniqueNIP = generateUniqueNIP();

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName, {
            bikinAkun: true,
            nip: uniqueNIP,
            password: 'rahasia123',
        });

        const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
        await expect(btnSimpan).toBeEnabled({ timeout: TIMEOUT_MEDIUM });
        await btnSimpan.click();

        const formError = await checkFormError(page);
        if (formError) throw new Error(`Backend rejected: ${formError}`);

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: new RegExp(uniqueNIP) }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 4. ERROR HANDLING — Duplikat
    // =========================================
    test('UI menampilkan error duplikat dari backend (Error Handling)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Duplikat ${suffix}`;
        const uniqueNIP = generateUniqueNIP();

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName, {
            bikinAkun: true,
            nip: uniqueNIP,
            password: 'rahasia123',
        });
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        await openTambahModal(page);
        await fillFormPegawai(page, `[E2E] Duplikat 2 ${suffix}`, {
            bikinAkun: true,
            nip: uniqueNIP,   // ← NIP sama, sengaja untuk trigger duplicate
            password: 'rahasia123',
        });
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        const errorBox = page.locator('div.bg-red-50 p.text-red-700');
        await expect(errorBox).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 5. EDIT
    // =========================================
    test('User bisa mengedit Pegawai (Happy Path)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Edit ${suffix}`;

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniqueName });
        // ✅ FIX: pakai exact:true supaya tidak bentrok dengan tombol "Edit NIP"
        const btnEdit = row.getByRole('button', { name: 'Edit', exact: true });
        await expect(btnEdit).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await btnEdit.click();

        await expect(
            page.getByRole('heading', { name: 'Edit Pegawai' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        const updatedName = `${uniqueName} Updated`;
        await page.getByPlaceholder('Nama lengkap').fill(updatedName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', {
                name: new RegExp(updatedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
            })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 6. HAPUS
    // =========================================
    test('Alur hapus Pegawai dengan pembatalan & konfirmasi (Happy Path)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Hapus ${suffix}`;

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniqueName });
        const btnHapus = row.getByRole('button', { name: /Hapus/i });
        await expect(btnHapus).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        await btnHapus.click();
        await expect(page.getByText('Hapus Pegawai')).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await page.getByRole('button', { name: 'Batal' }).click();

        await btnHapus.click();
        await page.getByRole('button', { name: 'Ya, Hapus Data' }).click();

        await expect(
            page.getByRole('cell', {
                name: new RegExp(uniqueName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
            })
        ).toBeHidden({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. SEARCH
    // =========================================
    test('Search by nama (debounce) — filter tabel', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Search ${suffix}`;

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        const searchInput = page.getByPlaceholder(/Cari nama atau NIP/i);
        await searchInput.fill(uniqueName);
        await page.waitForTimeout(1200);

        await expect(page).toHaveURL(new RegExp(`search=`));
        await expect(
            page.getByRole('cell', {
                name: new RegExp(uniqueName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
            }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    test('Search NIP tidak ketemu → pesan "Tidak ada pegawai"', async ({ page }) => {
        await page.getByPlaceholder(/Cari nama atau NIP/i).fill('NIP-TIDAK-ADA-XYZ-99999');
        await page.waitForTimeout(1200);

        await expect(page.getByText(/Tidak ada pegawai/i)).toBeVisible({
            timeout: TIMEOUT_MEDIUM,
        });
    });

    // =========================================
    // 8. NAVIGASI
    // =========================================
    test('Klik tombol "Golongan" navigasi ke halaman riwayat golongan', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Navigasi ${suffix}`;

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniqueName });
        const btnGolongan = row.getByRole('link', { name: /Golongan/i });
        await expect(btnGolongan).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await btnGolongan.click();

        await expect(page).toHaveURL(/\/pegawai\/\d+\/riwayat-golongan/);
        await expect(
            page.getByRole('heading', { name: 'Riwayat Golongan' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    test('Klik tombol "Jabatan" navigasi ke halaman riwayat jabatan', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const uniqueName = `[E2E] Navigasi Jab ${suffix}`;

        await openTambahModal(page);
        await fillFormPegawai(page, uniqueName);
        await page.getByRole('button', { name: 'Simpan Data' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        const row = page.locator('tr').filter({ hasText: uniqueName });
        const btnJabatan = row.getByRole('link', { name: /Jabatan/i });
        await expect(btnJabatan).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await btnJabatan.click();

        await expect(page).toHaveURL(/\/pegawai\/\d+\/riwayat-jabatan/);
        await expect(
            page.getByRole('heading', { name: 'Riwayat Jabatan' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 9. ACCESSIBILITY — Modal Escape
    // =========================================
    test('Escape tidak menutup modal — tombol X tetap bisa (a11y)', async ({ page }) => {
        await openTambahModal(page);

        await page.keyboard.press('Escape');
        await expect(
            page.getByRole('heading', { name: 'Tambah Pegawai' })
        ).toBeVisible({ timeout: TIMEOUT_SHORT });

        await page.getByRole('button', { name: 'Tutup modal' }).click();
        await expect(
            page.getByRole('heading', { name: 'Tambah Pegawai' })
        ).toBeHidden({ timeout: TIMEOUT_SHORT });
    });
});