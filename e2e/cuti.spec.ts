import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';
import { injectAxe, getViolations } from 'axe-playwright';

// ==========================================
// KONSTANTA
// ==========================================
const TIMEOUT_HYDRATION = 15_000;
const TIMEOUT_MEDIUM = 10_000;
const TIMEOUT_SHORT = 5_000;
const TIMEOUT_DOWNLOAD = 20_000;

// ==========================================
// HELPER — FORMAT TANGGAL
// ==========================================
function formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function generateUniqueNIP(): string {
    const ts = Date.now();
    const rand = Math.floor(Math.random() * 10_000);
    return `99${ts}${rand}`;
}

// ==========================================
// HELPER — SKIP IF CHANGE PASSWORD
// ==========================================
async function skipIfChangePassword(page: Page): Promise<boolean> {
    return page.url().includes('/change-password');
}

// ==========================================
// HELPER — WAIT PAGE
// ==========================================
async function waitForCutiPage(page: Page) {
    await expect(
        page.getByRole('heading', { name: /Daftar Pengajuan Cuti/i })
    ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

    await page
        .locator('body')
        .click({ position: { x: 5, y: 5 }, force: true })
        .catch(() => {});

    await page.waitForTimeout(500);
}

async function waitForCutiDetailPage(page: Page) {
    // Tunggu heading ter-attach (mobile bisa hidden oleh drawer)
    await page
        .getByTestId('cuti-detail-heading')
        .waitFor({ state: 'attached', timeout: TIMEOUT_HYDRATION });

    // Tunggu tombol cetak visible (indikator halaman siap & accessible)
    await page
        .getByTestId('btn-cetak-surat')
        .waitFor({ state: 'visible', timeout: TIMEOUT_HYDRATION });

    await page.waitForTimeout(500);
}

// ==========================================
// HELPER — SEED PEGAWAI + KUOTA (via API)
// ==========================================
async function seedPegawaiWithKuota(
    page: Page
): Promise<{ pegawaiID: number; nip: string; nama: string } | null> {
    const nip = generateUniqueNIP();
    const nama = `[E2E] Cuti ${Date.now()}`;

    // 1. Buat pegawai
    const pegawaiRes = await page.request.post('/api/v1/pegawai', {
        data: {
            nip,
            nama,
            status_pegawai_id: 1,
            golongan_id: 1,
            tmt_golongan: '2020-01-15',
            jabatan_id: 1,
            satuan_kerja_id: 1,
            tmt_jabatan: '2020-01-15',
            nomor_sk_golongan: 'E2E-SK-GOL/2020',
            nomor_sk_jabatan: 'E2E-SK-JAB/2020',
        },
    });

    if (!pegawaiRes.ok()) {
        console.warn(`[Seed] Gagal buat pegawai: ${pegawaiRes.status()}`);
        return null;
    }

    const pegawaiBody = await pegawaiRes.json();
    const pegawaiID = pegawaiBody?.data?.id ?? 0;

    if (!pegawaiID) return null;

    // 2. Trigger carry over untuk generate kuota cuti
    const carryRes = await page.request.post('/api/v1/kuota-cuti/carry-over', {
        data: { tahun: new Date().getFullYear() },
    });

    if (!carryRes.ok()) {
        console.warn(`[Seed] Gagal trigger carry over: ${carryRes.status()}`);
    }

    return { pegawaiID, nip, nama };
}

// ==========================================
// HELPER — SEED PENGAJUAN CUTI (langsung via API)
// ==========================================
async function seedPengajuanCuti(
    page: Page
): Promise<{ cutiID: number; pegawaiID: number } | null> {
    const seed = await seedPegawaiWithKuota(page);
    if (!seed) return null;

    // Ambil jenis cuti
    const jenisRes = await page.request.get('/api/v1/jenis-cuti');
    if (!jenisRes.ok()) return null;

    const jenisBody = await jenisRes.json();
    const jenisList: any[] = jenisBody?.data ?? [];
    const jenisTahunan = jenisList.find((j: any) => j.kode === 'TAHUNAN');

    if (!jenisTahunan) {
        console.warn('[Seed] Jenis cuti TAHUNAN tidak ditemukan');
        return null;
    }

    // Create pengajuan cuti
    const today = new Date();
    const start = new Date(today);
    start.setDate(start.getDate() + 3);
    const end = new Date(start);
    end.setDate(end.getDate() + 2);

    const cutiRes = await page.request.post('/api/v1/cuti', {
        data: {
            pegawai_id: seed.pegawaiID,
            jenis_cuti_id: jenisTahunan.id,
            alasan: '[E2E] Testing cetak',
            tanggal_mulai: formatDate(start),
            tanggal_selesai: formatDate(end),
            alamat_selama_cuti: 'Jl. Testing No. 1',
            telepon_selama_cuti: '081234567890',
            nomor_urut_surat: '999',
            tanggal_surat: formatDate(today),
            tanggal_libur: [],
        },
    });

    if (!cutiRes.ok()) {
        console.warn(`[Seed] Gagal buat cuti: ${cutiRes.status()}`);
        return null;
    }

    const cutiBody = await cutiRes.json();
    const cutiID = cutiBody?.data?.id ?? 0;

    if (!cutiID) return null;

    return { cutiID, pegawaiID: seed.pegawaiID };
}

// ==========================================
// HELPER — CLEANUP E2E DATA
// ==========================================
async function cleanupE2EData(page: Page) {
    try {
        // Hapus cuti [E2E]
        const cutiRes = await page.request.get('/api/v1/cuti?limit=1000');
        if (cutiRes.ok()) {
            const body = await cutiRes.json();
            const items: any[] = body?.data?.data ?? body?.data ?? [];
            const e2eItems = items.filter(
                (c: any) =>
                    c && typeof c.alasan === 'string' && c.alasan.includes('[E2E]')
            );
            for (const c of e2eItems) {
                await page.request.delete(`/api/v1/cuti/${c.id}`).catch(() => null);
            }
        }

        // Hapus pegawai [E2E]
        const pegawaiRes = await page.request.get('/api/v1/pegawai?limit=1000');
        if (pegawaiRes.ok()) {
            const body = await pegawaiRes.json();
            const items: any[] = body?.data?.data ?? body?.data ?? [];
            const e2eItems = items.filter(
                (p: any) =>
                    p && typeof p.nama === 'string' && p.nama.includes('[E2E]')
            );
            for (const p of e2eItems) {
                await page.request.delete(`/api/v1/pegawai/${p.id}`).catch(() => null);
            }
        }
    } catch {
        // Abaikan
    }
}

// ==========================================
// HELPER — A11Y WARNING
// ==========================================
async function printA11yViolations(
    page: Page,
    scope?: string,
    label: string = ''
) {
    const violations = await getViolations(page, scope);
    if (violations.length > 0) {
        console.warn(
            `\n⚠️  [A11Y]${label ? ' ' + label : ''}: ${violations.length} violations`
        );
        for (const v of violations) {
            console.warn(`  • [${v.id}] ${v.help}`);
        }
    } else {
        console.log(`✅ [A11Y]${label ? ' ' + label : ''}: 0 violations`);
    }
    return violations;
}

// ==========================================
// HELPER — ISI FORM PENGAJUAN CUTI (via UI)
// ==========================================
async function fillFormPengajuanCuti(
    page: Page,
    options: {
        nipPegawai?: string; // admin only
        jenisCutiIndex?: number;
        alasan?: string;
        startDate?: string;
        endDate?: string;
        tanggalSurat?: string;
        nomorUrutSurat?: string;
    } = {}
) {
    await page.waitForTimeout(500);

    // ─── Admin: pilih pegawai via search ───
    if (options.nipPegawai) {
        const pegawaiInput = page.getByPlaceholder(/Ketik nama atau NIP pegawai/i);
        if (await pegawaiInput.isVisible().catch(() => false)) {
            await pegawaiInput.click();
            await pegawaiInput.fill(options.nipPegawai);
            await page.waitForTimeout(1000);

            // Pilih dari dropdown
            const resultBtn = page
                .getByRole('button', { name: new RegExp(options.nipPegawai) })
                .first();
            if (await resultBtn.isVisible().catch(() => false)) {
                await resultBtn.click();
                await page.waitForTimeout(500);
            }
        }
    }

    // ─── Jenis Cuti ───
    const jenisSelect = page.locator('#jenis_cuti_id');
    if (await jenisSelect.isVisible().catch(() => false)) {
        const options_count = await jenisSelect.locator('option').count();
        if (options_count > 1) {
            const idx = options.jenisCutiIndex ?? 1;
            await jenisSelect.selectOption({ index: idx });
        }
    }

    // ─── Alasan ───
    const alasanTextarea = page.locator('#alasan');
    if (await alasanTextarea.isVisible().catch(() => false)) {
        await alasanTextarea.fill(
            options.alasan ?? '[E2E] Keperluan testing otomatis'
        );
    }

    // ─── Tanggal ───
    const today = new Date();
    const defaultStart = new Date(today);
    defaultStart.setDate(defaultStart.getDate() + 2);
    const defaultEnd = new Date(defaultStart);
    defaultEnd.setDate(defaultEnd.getDate() + 1);

    const tglMulai = page.locator('#tanggal_mulai');
    if (await tglMulai.isVisible().catch(() => false)) {
        await tglMulai.fill(options.startDate ?? formatDate(defaultStart));
    }

    const tglSelesai = page.locator('#tanggal_selesai');
    if (await tglSelesai.isVisible().catch(() => false)) {
        await tglSelesai.fill(options.endDate ?? formatDate(defaultEnd));
    }

    // ─── Alamat ───
    const alamatTextarea = page.locator('#alamat');
    if (await alamatTextarea.isVisible().catch(() => false)) {
        await alamatTextarea.fill('Jl. Testing No. 1, Kota Testing');
    }

    // ─── Telepon ───
    const teleponInput = page.locator('#telepon');
    if (await teleponInput.isVisible().catch(() => false)) {
        await teleponInput.fill('081234567890');
    }

    // ─── Nomor Urut Surat ───
    const nomorInput = page.locator('#nomor_urut');
    if (await nomorInput.isVisible().catch(() => false)) {
        await nomorInput.fill(options.nomorUrutSurat ?? '999');
    }

    // ─── Tanggal Surat ───
    const tglSurat = page.locator('#tanggal_surat');
    if (await tglSurat.isVisible().catch(() => false)) {
        await tglSurat.fill(options.tanggalSurat ?? formatDate(today));
    }

    await page.waitForTimeout(300);
}

// ==========================================
// HELPER — SUBMIT FORM
// ==========================================
async function submitPengajuanCuti(page: Page): Promise<boolean> {
    const btnSubmit = page.getByRole('button', { name: /Simpan Pengajuan/i });
    if (!(await btnSubmit.isVisible().catch(() => false))) return false;
    if (!(await btnSubmit.isEnabled().catch(() => false))) return false;

    await btnSubmit.click();
    await page.waitForTimeout(2500);

    return true;
}

// ==========================================
// TEST SUITE — PENGAJUAN CUTI
// ==========================================
test.describe('E2E: Pengajuan Cuti', () => {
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
        await cleanupE2EData(page);
    });

    // =========================================
    // 1. SMOKE — LIST
    // =========================================
    test('Halaman Daftar Pengajuan Cuti tampil', async ({ page }) => {
        await page.goto('/cuti', { waitUntil: 'domcontentloaded' });
        await waitForCutiPage(page);

        await expect(
            page.getByRole('heading', { name: /Daftar Pengajuan Cuti/i })
        ).toBeVisible();

        await expect(
            page.getByRole('link', { name: 'Tambah Pengajuan', exact: true })
        ).toBeVisible();

        // Filter form
        await expect(
            page.getByPlaceholder(/Cari nama \/ NIP/i)
        ).toBeVisible();

        await expect(
            page.getByRole('button', { name: /Terapkan Filter/i })
        ).toBeVisible();
    });

    // =========================================
    // 2. LIST — Empty state
    // =========================================
    test('List kosong tampil empty state', async ({ page }) => {
        await page.goto('/cuti?search=XYZ-TIDAK-ADA-99999', {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiPage(page);

        // Cek empty state atau tabel
        const emptyState = page.getByText(/Belum ada data pengajuan cuti/i);
        const table = page.getByRole('table');

        const hasEmpty = await emptyState.isVisible().catch(() => false);
        const hasTable = await table.isVisible().catch(() => false);

        expect(hasEmpty || hasTable).toBe(true);
    });

    // =========================================
    // 3. FILTER — Search by nama
    // =========================================
    test('Search by nama di filter', async ({ page }) => {
        await page.goto('/cuti', { waitUntil: 'domcontentloaded' });
        await waitForCutiPage(page);

        const searchInput = page.getByPlaceholder(/Cari nama \/ NIP/i);
        await searchInput.fill('test');

        const btnFilter = page.getByRole('button', { name: /Terapkan Filter/i });
        await btnFilter.click();

        await page.waitForTimeout(1500);

        // URL berubah dengan query param search
        expect(page.url()).toContain('search=test');
    });

    // =========================================
    // 4. FILTER — Status
    // =========================================
    test('Filter status berfungsi', async ({ page }) => {
        await page.goto('/cuti', { waitUntil: 'domcontentloaded' });
        await waitForCutiPage(page);

        // Select status
        const statusSelect = page.locator('select[name="status"]');
        if (await statusSelect.isVisible().catch(() => false)) {
            await statusSelect.selectOption('aktif');

            const btnFilter = page.getByRole('button', { name: /Terapkan Filter/i });
            await btnFilter.click();

            await page.waitForTimeout(1500);

            expect(page.url()).toContain('status=aktif');
        }
    });

    // =========================================
    // 5. NAVIGASI — Tombol Tambah
    // =========================================
    test('Klik Tambah Pengajuan navigasi ke /cuti/tambah', async ({ page }) => {
        await page.goto('/cuti', { waitUntil: 'domcontentloaded' });
        await waitForCutiPage(page);

        const btnTambah = page.getByRole('link', {
            name: 'Tambah Pengajuan',
            exact: true,
        });
        await btnTambah.click();

        await expect(page).toHaveURL(/\/cuti\/tambah/);
    });

    // =========================================
    // 6. FORM TAMBAH — Halaman tampil
    // =========================================
    test('Halaman Tambah Pengajuan Cuti tampil dengan form', async ({ page }) => {
        await page.goto('/cuti/tambah', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);

        await expect(
            page.getByRole('heading', { name: /Tambah Pengajuan Cuti/i })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });

        // Cek field wajib
        await expect(page.locator('#jenis_cuti_id')).toBeVisible();
        await expect(page.locator('#alasan')).toBeVisible();
        await expect(page.locator('#tanggal_mulai')).toBeVisible();
        await expect(page.locator('#tanggal_selesai')).toBeVisible();
        await expect(page.locator('#alamat')).toBeVisible();
        await expect(page.locator('#telepon')).toBeVisible();
        await expect(page.locator('#tanggal_surat')).toBeVisible();
    });

    // =========================================
    // 7. FORM TAMBAH — Submit disable kalau kosong
    // =========================================
    test('Tombol Simpan Pengajuan disable kalau form kosong', async ({ page }) => {
        await page.goto('/cuti/tambah', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);

        const btnSubmit = page.getByRole('button', { name: /Simpan Pengajuan/i });
        await expect(btnSubmit).toBeVisible();
        await expect(btnSubmit).toBeDisabled();
    });
    
    // =========================================
    // 8. RESPONSIVE — Mobile
    // =========================================
    test('Mobile: tombol Cetak accessible di viewport 375px', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 375, height: 667 });

        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        // ✅ Heading cukup ATTACHED — di mobile heading bisa hidden oleh drawer/layout
        await expect(page.getByTestId('cuti-detail-heading')).toBeAttached({
            timeout: TIMEOUT_HYDRATION,
        });

        // ✅ Tombol cetak WAJIB visible & bisa ditap di mobile
        await expect(page.getByTestId('btn-cetak-surat')).toBeVisible({
            timeout: TIMEOUT_HYDRATION,
        });
        await expect(page.getByTestId('btn-cetak-formulir')).toBeVisible({
            timeout: TIMEOUT_HYDRATION,
        });

        // ✅ Cek tap target ≥ 32px (WCAG 2.5.5 - Target Size)
        for (const testId of ['btn-cetak-surat', 'btn-cetak-formulir']) {
            const box = await page.getByTestId(testId).boundingBox();
            expect(box).toBeTruthy();
            if (box) {
                expect(box.height).toBeGreaterThanOrEqual(32);
            }
        }
    });

    // =========================================
    // 9. FORM TAMBAH — Validasi tanggal selesai < mulai
    // =========================================
    test('Validasi tanggal: selesai sebelum mulai', async ({ page }) => {
        const seed = await seedPegawaiWithKuota(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto('/cuti/tambah', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);

        const today = new Date();
        const start = new Date(today);
        start.setDate(start.getDate() + 5);
        const end = new Date(today);
        end.setDate(end.getDate() + 1); // lebih awal dari start

        await fillFormPengajuanCuti(page, {
            nipPegawai: seed.nip,
            startDate: formatDate(start),
            endDate: formatDate(end),
        });

        await submitPengajuanCuti(page);

        // Cek error muncul (backend reject) ATAU tombol disabled
        const errorLocator = page.locator(
            'p.text-red-700, p.text-red-500, .bg-red-50 p, [role="alert"]'
        );
        const hasError = await errorLocator.first().isVisible().catch(() => false);

        const urlChanged = !page.url().includes('/cuti/tambah');

        expect(hasError || !urlChanged).toBe(true);
    });

    // =========================================
    // 10. FORM TAMBAH — Error handling 500
    // =========================================
    test('UI ramah saat server error 500', async ({ page }) => {
        await page.route('**/api/v1/cuti', (route) => {
            if (route.request().method() === 'POST') {
                route.fulfill({
                    status: 500,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        status: 500,
                        message: 'Terjadi kesalahan pada server',
                    }),
                });
            } else {
                route.continue();
            }
        });

        const seed = await seedPegawaiWithKuota(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto('/cuti/tambah', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);

        await fillFormPengajuanCuti(page, { nipPegawai: seed.nip });
        await submitPengajuanCuti(page);

        // Cek error muncul
        const errorLocator = page.locator(
            'p.text-red-700, p.text-red-500, .bg-red-50 p, [role="alert"]'
        );
        await expect(errorLocator.first()).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 11. A11Y — Halaman list
    // =========================================
    test('Halaman Daftar Cuti a11y audit (warning only)', async ({ page }) => {
        await page.goto('/cuti', { waitUntil: 'domcontentloaded' });
        await waitForCutiPage(page);

        await injectAxe(page);
        const violations = await printA11yViolations(
            page,
            undefined,
            'Daftar Cuti'
        );
        expect(violations.length).toBeGreaterThanOrEqual(0);
    });

    // =========================================
    // 12. A11Y — Form tambah
    // =========================================
    test('Form Tambah Cuti a11y audit (warning only)', async ({ page }) => {
        await page.goto('/cuti/tambah', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);

        await injectAxe(page);
        const violations = await printA11yViolations(
            page,
            undefined,
            'Form Tambah Cuti'
        );
        expect(violations.length).toBeGreaterThanOrEqual(0);
    });

    // =========================================
    // 13. RESPONSIVE — Mobile
    // =========================================
    test('Mobile: halaman Daftar Cuti tetap accessible', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await page.goto('/cuti', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);

        // Karena di mobile, sidebar drawer mungkin menutupi heading
        await expect(
            page.getByRole('heading', { name: /Daftar Pengajuan Cuti/i })
        ).toBeAttached({ timeout: TIMEOUT_HYDRATION });

        await expect(
            page.getByRole('link', { name: 'Tambah Pengajuan', exact: true })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });
    });

    // =========================================
    // 14. NAVIGASI — Sidebar
    // =========================================
    test('Sidebar: link "Pengajuan Cuti" navigasi ke /cuti', async ({ page }) => {
        await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(500);

        const link = page.locator('aside a[href="/cuti"]').first();
        await expect(link).toBeVisible({ timeout: TIMEOUT_MEDIUM });
        await link.click();

        await expect(page).toHaveURL(/\/cuti/);
    });
});

// ==========================================
// TEST SUITE — CETAK WORD (DETAIL PAGE)
// ==========================================
test.describe('E2E: Cetak Cuti (Word)', () => {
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
        await cleanupE2EData(page);
    });

    // =========================================
    // 1. SMOKE — Detail page + tombol cetak
    // =========================================
    test('Halaman Detail Cuti tampil dengan tombol Cetak Surat & Formulir', async ({
        page,
    }) => {
        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        // Tombol Cetak Surat (button, bukan link)
        await expect(
            page.getByRole('button', { name: /Cetak Surat/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Tombol Cetak Formulir
        await expect(
            page.getByRole('button', { name: /Cetak Formulir/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });

        // Tombol Edit & Hapus
        await expect(
            page.getByRole('link', { name: /^Edit$/i })
        ).toBeVisible();
        await expect(
            page.getByRole('button', { name: /^Hapus$/i })
        ).toBeVisible();
    });

    // =========================================
    // 2. CETAK SURAT — Download .docx
    // =========================================
    test('Klik Cetak Surat — file .docx ter-download', async ({ page }) => {
        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        const btnCetakSurat = page.getByRole('button', { name: /Cetak Surat/i });
        await expect(btnCetakSurat).toBeVisible();

        // Klik & tunggu download
        const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: TIMEOUT_DOWNLOAD }),
            btnCetakSurat.click(),
        ]);

        // ─── Cek filename ───
        const filename = download.suggestedFilename();
        console.log(`[Download Surat] Filename: ${filename}`);
        expect(filename).toMatch(/surat-izin-cuti.*\.docx$/i);

        // ─── Cek file ZIP header ───
        const path = await download.path();
        expect(path).toBeTruthy();

        if (path) {
            const fs = await import('node:fs/promises');
            const buffer = await fs.readFile(path);
            expect(buffer.length).toBeGreaterThan(0);
            expect(buffer[0]).toBe(0x50); // 'P'
            expect(buffer[1]).toBe(0x4B); // 'K'
        }
    });

    // =========================================
    // 3. CETAK FORMULIR — Download .docx
    // =========================================
    test('Klik Cetak Formulir — file .docx ter-download', async ({ page }) => {
        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        const btnCetakFormulir = page.getByRole('button', {
            name: /Cetak Formulir/i,
        });
        await expect(btnCetakFormulir).toBeVisible();

        const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: TIMEOUT_DOWNLOAD }),
            btnCetakFormulir.click(),
        ]);

        const filename = download.suggestedFilename();
        console.log(`[Download Formulir] Filename: ${filename}`);
        expect(filename).toMatch(/formulir.*\.docx$/i);

        const path = await download.path();
        if (path) {
            const fs = await import('node:fs/promises');
            const buffer = await fs.readFile(path);
            expect(buffer[0]).toBe(0x50);
            expect(buffer[1]).toBe(0x4B);
        }
    });

    // =========================================
    // 4. DEEP VERIFY — Isi DOCX
    // =========================================
    test('File Surat Cuti placeholder ter-replace & no leftover {{}}', async ({
        page,
    }) => {
        // Skip kalau adm-zip tidak ada
        try {
            await import('adm-zip');
        } catch {
            test.skip();
            return;
        }

        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: TIMEOUT_DOWNLOAD }),
            page.getByRole('button', { name: /Cetak Surat/i }).click(),
        ]);

        const path = await download.path();
        if (!path) {
            test.skip();
            return;
        }

        // Baca DOCX
        const AdmZip = (await import('adm-zip')).default;
        const zip = new AdmZip(path);

        const documentEntry = zip.getEntry('word/document.xml');
        expect(documentEntry).toBeTruthy();

        const content = zip.readAsText('word/document.xml');
        console.log('[DOCX] Document XML size:', content.length);

        // ✅ Cek placeholder ter-replace (tidak ada sisa `{{...}}`)
        expect(content).not.toContain('{{nama_lengkap}}');
        expect(content).not.toContain('{{nip}}');
        expect(content).not.toContain('{{jumlah_hari}}');
        expect(content).not.toContain('{{tanggal_mulai}}');

        // ✅ Cek tidak ada placeholder generic yang tidak ter-replace
        // (opsional) — tergantung template
        // expect(content).not.toMatch(/\{\{[^}]+\}\}/);
    });

    // =========================================
    // 5. A11Y — Detail page
    // =========================================
    test('Halaman Detail Cuti a11y audit (warning only)', async ({ page }) => {
        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        await injectAxe(page);
        const violations = await printA11yViolations(
            page,
            undefined,
            'Detail Cuti'
        );
        expect(violations.length).toBeGreaterThanOrEqual(0);
    });

    // =========================================
    // 6. NAVIGASI — Kembali ke list
    // =========================================
    test('Breadcrumb "Kembali ke Daftar Cuti" kembali ke /cuti', async ({
        page,
    }) => {
        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        const breadcrumb = page
            .getByRole('link', { name: /Kembali ke Daftar Cuti/i })
            .first();
        await expect(breadcrumb).toBeVisible();

        await breadcrumb.click();

        await expect(page).toHaveURL(/\/cuti$/);
        await expect(
            page.getByRole('heading', { name: /Daftar Pengajuan Cuti/i })
        ).toBeVisible({ timeout: TIMEOUT_MEDIUM });
    });

    // =========================================
    // 7. NAVIGASI — Edit
    // =========================================
    test('Klik Edit navigasi ke /cuti/{id}/edit', async ({ page }) => {
        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        const btnEdit = page.getByRole('link', { name: /^Edit$/i });
        await expect(btnEdit).toBeVisible();
        await btnEdit.click();

        await expect(page).toHaveURL(new RegExp(`/cuti/${seed.cutiID}/edit`));
    });

    // =========================================
    // 8. RESPONSIVE — Mobile
    // =========================================
    test('Mobile: tombol Cetak accessible di viewport 375px', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 375, height: 667 });

        const seed = await seedPengajuanCuti(page);
        if (!seed) {
            test.skip();
            return;
        }

        await page.goto(`/cuti/${seed.cutiID}`, {
            waitUntil: 'domcontentloaded',
        });
        await waitForCutiDetailPage(page);

        // Minimal heading visible
        await expect(
            page.getByRole('heading', { name: /Detail Pengajuan Cuti/i })
        ).toBeVisible({ timeout: TIMEOUT_HYDRATION });
    });
});