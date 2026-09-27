import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';

// ==========================================
// KONSTANTA
// ==========================================
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;

// ==========================================
// HELPER — TUNGGU HALAMAN PEGAWAI INTERAKTIF
// ==========================================
async function waitForPegawaiPage(page: Page) {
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
// HELPER — GENERATE ID UNIK
// ==========================================
function generateUniqueId(): { timestamp: number; random: number; suffix: string } {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10_000);
    return { timestamp, random, suffix: `${timestamp}${random}` };
}

// ==========================================
// HELPER — GENERATE NIP UNIK (HANYA DIGIT)
// ==========================================
function generateUniqueNIP(prefix: number = 88): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10_000)
        .toString()
        .padStart(4, '0');
    return `${prefix}${timestamp}${random}`;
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

    throw new Error(`Modal "Tambah Pegawai" tidak terbuka setelah ${MAX_ATTEMPTS} percobaan.`);
}

// ==========================================
// HELPER — SELECT DROPDOWN (dengan guard option kosong)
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
// HELPER — ISI FORM PEGAWAI (Tambah)
// ==========================================
async function fillFormPegawai(
    page: Page,
    nama: string,
    options?: { nip?: string }
) {
    await page.getByPlaceholder('Dr.').fill('');
    await page.getByPlaceholder('Nama lengkap').fill(nama);
    await page.getByPlaceholder('M.Kom.').fill('');

    const nip = options?.nip ?? generateUniqueNIP();
    await page.getByPlaceholder('199001012020011001').fill(nip);

    await selectOptionIfAvailable(page, 0, 1); // Status Pegawai
    await selectOptionIfAvailable(page, 1, 1); // Golongan

    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(1).fill('2020-01-15');
    await page.getByPlaceholder('800/SK-GOL/2026').fill('E2E-SK-GOL/2020');

    await selectOptionIfAvailable(page, 2, 1); // Jabatan
    await selectOptionIfAvailable(page, 3, 1); // Satuan Kerja

    await dateInputs.nth(2).fill('2020-01-15');
    await page.getByPlaceholder('800/SK-JAB/2026').fill('E2E-SK-JAB/2020');

    await page.waitForTimeout(500);
}

// ==========================================
// HELPER — BUAT PEGAWAI BARU (untuk dipakai test edit NIP)
// ==========================================
async function createPegawaiBaru(
    page: Page,
    nama: string,
    nip: string
): Promise<void> {
    await openTambahModal(page);
    await fillFormPegawai(page, nama, { nip });

    const btnSimpan = page.getByRole('button', { name: 'Simpan Data' });
    await expect(btnSimpan).toBeEnabled({ timeout: TIMEOUT_MEDIUM });
    await btnSimpan.click();

    // Cek error backend
    const modal = page.getByRole('dialog');
    await page.waitForTimeout(800);
    if (await modal.isVisible().catch(() => false)) {
        const errorBox = modal.locator('div.bg-red-50 p.text-red-700');
        if (await errorBox.isVisible().catch(() => false)) {
            const errText = (await errorBox.first().textContent())?.trim();
            throw new Error(`Gagal buat pegawai: ${errText}`);
        }
    }

    await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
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

            await firstRow
                .getByRole('button', { name: /Hapus/i })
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
        // abaikan
    }
}

// ==========================================
// HELPER — SKIP KALAU DI /change-password
// ==========================================
async function skipIfChangePassword(page: Page): Promise<boolean> {
    return page.url().includes('/change-password');
}

// ==========================================
// HELPER — BUKA MODAL EDIT NIP UNTUK PEGAWAI
// ==========================================
async function openEditNIPModal(page: Page, namaPegawai: string): Promise<void> {
    const row = page.locator('tr').filter({ hasText: namaPegawai });
    await expect(row).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    const btnEditNIP = row.getByRole('button', { name: 'Edit NIP' });
    await expect(btnEditNIP).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    await btnEditNIP.click();

    await expect(
        page.getByRole('heading', { name: 'Edit NIP Pegawai' })
    ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
}

// ==========================================
// HELPER — AMBIL pegawaiID DARI TOMBOL "Audit NIP"
// ==========================================
async function getPegawaiIDFromRow(page: Page, namaPegawai: string): Promise<string> {
    const row = page.locator('tr').filter({ hasText: namaPegawai });
    await expect(row).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    const linkAudit = row.getByRole('link', { name: /Audit NIP/i });
    await expect(linkAudit).toBeVisible({ timeout: TIMEOUT_MEDIUM });

    const href = await linkAudit.getAttribute('href');
    const match = href?.match(/\/pegawai\/(\d+)\/audit-nip/);
    const pegawaiID = match?.[1];

    if (!pegawaiID) {
        throw new Error(`Gagal ambil ID pegawai dari href: ${href}`);
    }
    return pegawaiID;
}

// ==========================================
// TEST SUITE
// ==========================================
test.describe('E2E: Kepegawaian - Edit NIP & Audit NIP', () => {

    test.beforeEach(async ({ page }) => {
        await clearSession(page);
        await loginAsAdmin(page);

        if (await skipIfChangePassword(page)) {
            test.skip();
            return;
        }

        await page.goto('/pegawai', { waitUntil: 'domcontentloaded' });
        await waitForPegawaiPage(page);
    });

    test.afterEach(async ({ page }) => {
        if (await skipIfChangePassword(page)) return;
        await cleanupE2EData(page);
    });

    // =========================================
    // 1. EDIT NIP — HAPPY PATH
    // =========================================
    test('Admin bisa edit NIP pegawai (Happy Path)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] NIP ${suffix}`;
        const nipLama = generateUniqueNIP(88);
        const nipBaru = generateUniqueNIP(77);

        // 1. Buat pegawai dulu
        await createPegawaiBaru(page, namaPegawai, nipLama);

        // 2. Buka modal Edit NIP
        await openEditNIPModal(page, namaPegawai);

        // 3. Cek NIP lama tampil (read-only)
        const inputNIPLama = page.locator(
            'div:has(> label:has-text("NIP Lama")) input'
        ).first();
        await expect(inputNIPLama).toHaveValue(nipLama);

        // 4. Isi NIP baru + alasan
        await page.locator('#input-nip-baru').fill(nipBaru);
        await page.locator('#input-alasan').fill('Perbaikan typo digit ke-10 hasil E2E');

        // 5. Submit
        const btnSimpan = page.getByRole('button', { name: 'Simpan NIP Baru' });
        await expect(btnSimpan).toBeEnabled({ timeout: TIMEOUT_MEDIUM });
        await btnSimpan.click();

        // 6. Modal tutup, NIP baru muncul di tabel
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByRole('cell', { name: new RegExp(nipBaru) }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 2. EDIT NIP — BATAL MENUTUP MODAL
    // =========================================
    test('Klik Batal menutup modal Edit NIP tanpa mengubah NIP', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Batal ${suffix}`;
        const nipLama = generateUniqueNIP(88);
        const nipBaru = generateUniqueNIP(77);

        await createPegawaiBaru(page, namaPegawai, nipLama);
        await openEditNIPModal(page, namaPegawai);

        await page.locator('#input-nip-baru').fill(nipBaru);
        await page.locator('#input-alasan').fill('Alasan yang cukup panjang untuk test');

        await page.getByRole('button', { name: 'Batal' }).click();

        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_SHORT });

        // NIP lama masih ada, NIP baru TIDAK muncul
        const row = page.locator('tr').filter({ hasText: namaPegawai });
        await expect(row.locator('td').filter({ hasText: nipLama })).toBeVisible();
        await expect(row.locator('td').filter({ hasText: nipBaru })).toBeHidden();
    });

    // =========================================
    // 3. EDIT NIP — VALIDASI FE (NIP kosong)
    // =========================================
    test('Tombol Simpan NIP disabled saat NIP baru kosong (Validasi FE)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Val NIP ${suffix}`;
        const nipLama = generateUniqueNIP(88);

        await createPegawaiBaru(page, namaPegawai, nipLama);
        await openEditNIPModal(page, namaPegawai);

        // Hanya isi alasan, NIP kosong
        await page.locator('#input-alasan').fill('Alasan yang cukup panjang untuk test');

        const btnSimpan = page.getByRole('button', { name: 'Simpan NIP Baru' });
        await expect(btnSimpan).toBeDisabled();
    });

    // =========================================
    // 4. EDIT NIP — VALIDASI FE (NIP non-numerik)
    // =========================================
    test('Tombol Simpan NIP disabled saat NIP mengandung huruf (Validasi FE)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Val Alpha ${suffix}`;
        const nipLama = generateUniqueNIP(88);

        await createPegawaiBaru(page, namaPegawai, nipLama);
        await openEditNIPModal(page, namaPegawai);

        await page.locator('#input-nip-baru').fill('ABCDE12345');
        await page.locator('#input-alasan').fill('Alasan yang cukup panjang untuk test');

        const btnSimpan = page.getByRole('button', { name: 'Simpan NIP Baru' });
        await expect(btnSimpan).toBeDisabled();
    });

    // =========================================
    // 5. EDIT NIP — VALIDASI FE (alasan < 10 char)
    // =========================================
    test('Tombol Simpan NIP disabled saat alasan < 10 karakter (Validasi FE)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Val Alasan ${suffix}`;
        const nipLama = generateUniqueNIP(88);
        const nipBaru = generateUniqueNIP(77);

        await createPegawaiBaru(page, namaPegawai, nipLama);
        await openEditNIPModal(page, namaPegawai);

        await page.locator('#input-nip-baru').fill(nipBaru);
        await page.locator('#input-alasan').fill('pendek'); // 6 char

        const btnSimpan = page.getByRole('button', { name: 'Simpan NIP Baru' });
        await expect(btnSimpan).toBeDisabled();

        // Isi alasan >= 10 char → tombol enable
        await page.locator('#input-alasan').fill('Alasan yang cukup panjang');
        await expect(btnSimpan).toBeEnabled({ timeout: TIMEOUT_SHORT });
    });

    // =========================================
    // 6. EDIT NIP — DUPLIKAT → error dari backend
    // =========================================
    test('Edit NIP dengan NIP yang sudah dipakai → error backend', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawaiA = `[E2E] Dup A ${suffix}`;
        const namaPegawaiB = `[E2E] Dup B ${suffix}`;
        const nipA = generateUniqueNIP(88);
        const nipB = generateUniqueNIP(77);

        // Buat 2 pegawai dengan NIP berbeda
        await createPegawaiBaru(page, namaPegawaiA, nipA);
        await createPegawaiBaru(page, namaPegawaiB, nipB);

        // Coba edit pegawai B → pakai NIP A (duplikat)
        await openEditNIPModal(page, namaPegawaiB);

        await page.locator('#input-nip-baru').fill(nipA);
        await page.locator('#input-alasan').fill('Test duplikat NIP dari E2E');

        const btnSimpan = page.getByRole('button', { name: 'Simpan NIP Baru' });
        await expect(btnSimpan).toBeEnabled({ timeout: TIMEOUT_MEDIUM });
        await btnSimpan.click();

        // Error backend muncul di modal
        const errorBox = page.getByRole('dialog').locator('div.bg-red-50 p.text-red-700');
        await expect(errorBox).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. AUDIT NIP — HALAMAN KOSONG
    // =========================================
    test('Halaman Audit NIP tampil dengan empty state (belum ada perubahan)', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Audit Empty ${suffix}`;
        const nipLama = generateUniqueNIP(88);

        await createPegawaiBaru(page, namaPegawai, nipLama);

        // Ambil ID pegawai dari href tombol "Audit NIP"
        const pegawaiID = await getPegawaiIDFromRow(page, namaPegawai);

        await page.goto(`/pegawai/${pegawaiID}/audit-nip`, {
            waitUntil: 'domcontentloaded',
        });

        await expect(
            page.getByRole('heading', { name: 'Audit NIP' })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        await expect(
            page.getByText(/Belum ada riwayat perubahan NIP/i)
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 8. AUDIT NIP — MUNCUL SETELAH EDIT
    // =========================================
    test('Audit NIP menampilkan riwayat setelah edit NIP', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Audit After ${suffix}`;
        const nipLama = generateUniqueNIP(88);
        const nipBaru = generateUniqueNIP(77);
        const alasan = 'Perbaikan typo digit ke-10 hasil E2E audit';

        await createPegawaiBaru(page, namaPegawai, nipLama);

        // Edit NIP
        await openEditNIPModal(page, namaPegawai);
        await page.locator('#input-nip-baru').fill(nipBaru);
        await page.locator('#input-alasan').fill(alasan);
        await page.getByRole('button', { name: 'Simpan NIP Baru' }).click();
        await expect(page.getByRole('dialog')).toBeHidden({ timeout: TIMEOUT_MEDIUM });

        // Ambil ID pegawai dari href tombol "Audit NIP"
        const pegawaiID = await getPegawaiIDFromRow(page, namaPegawai);

        // Buka halaman audit
        await page.goto(`/pegawai/${pegawaiID}/audit-nip`, {
            waitUntil: 'domcontentloaded',
        });

        await expect(
            page.getByRole('heading', { name: 'Audit NIP' })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        // Cek row audit berisi NIP lama, NIP baru, & alasan
        const auditRow = page.locator('tr').filter({ hasText: nipBaru }).first();
        await expect(auditRow).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await expect(auditRow.locator('td').filter({ hasText: nipLama })).toBeVisible();
        await expect(auditRow.locator('td').filter({ hasText: alasan })).toBeVisible();
    });

    // =========================================
    // 9. AUDIT NIP — BREADCRUMB KEMBALI
    // =========================================
    test('Breadcrumb "Pegawai" kembali ke halaman daftar pegawai', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Breadcrumb ${suffix}`;
        const nipLama = generateUniqueNIP(88);

        await createPegawaiBaru(page, namaPegawai, nipLama);

        const pegawaiID = await getPegawaiIDFromRow(page, namaPegawai);

        await page.goto(`/pegawai/${pegawaiID}/audit-nip`, {
            waitUntil: 'domcontentloaded',
        });

        await expect(
            page.getByRole('heading', { name: 'Audit NIP' })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        // Klik breadcrumb "Pegawai"
        const breadcrumb = page.locator('a[href="/pegawai"]').first();
        await expect(breadcrumb).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await breadcrumb.click();

        await expect(page).toHaveURL(/\/pegawai$/);
        await expect(
            page.getByRole('heading', { name: 'Data Pegawai' })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 10. AUDIT NIP — INFO PEGAWAI DI HEADER
    // =========================================
    test('Header Audit NIP menampilkan nama & NIP pegawai', async ({ page }) => {
        const { suffix } = generateUniqueId();
        const namaPegawai = `[E2E] Header ${suffix}`;
        const nipLama = generateUniqueNIP(88);

        await createPegawaiBaru(page, namaPegawai, nipLama);

        const pegawaiID = await getPegawaiIDFromRow(page, namaPegawai);

        await page.goto(`/pegawai/${pegawaiID}/audit-nip`, {
            waitUntil: 'domcontentloaded',
        });

        await expect(
            page.getByRole('heading', { name: 'Audit NIP' })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        // Nama & NIP muncul di header
        await expect(
            page.getByText(namaPegawai, { exact: false }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await expect(
            page.getByText(nipLama, { exact: false }).first()
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });
});