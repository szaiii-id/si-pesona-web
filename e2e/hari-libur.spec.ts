import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession, pilihTanggalKalender, pilihRentangKalender } from './helpers';

async function cleanupE2EHolidays(page: Page) {
	try {
		const res = await page.request.get('/api/v1/hari-libur');
		if (!res.ok()) return;
		const body = await res.json();
		const items: any[] = body?.data ?? [];
		for (const item of items) {
			if (typeof item?.nama === 'string' && item.nama.includes('[E2E]')) {
				await page.request.delete(`/api/v1/hari-libur/${item.id}`).catch(() => null);
			}
		}
	} catch {
		// ignore cleanup error
	}
}

async function ensure2027Empty(page: Page) {
	const res = await page.request.get('/api/v1/hari-libur?tahun=2027');
	if (!res.ok()) return;
	const body = await res.json();
	const items: any[] = body?.data ?? [];
	for (const item of items) {
		await page.request.delete(`/api/v1/hari-libur/${item.id}`).catch(() => null);
	}
}

test.describe('E2E: Master Hari Libur', () => {
	test.beforeEach(async ({ page }) => {
		await clearSession(page);
		await loginAsAdmin(page);
	});

	test.afterEach(async ({ page }) => {
		await cleanupE2EHolidays(page);
	});

	test('halaman Master Hari Libur tampil dan CRUD manual berfungsi', async ({ page }) => {
		await cleanupE2EHolidays(page);
		await page.goto('/master-hari-libur', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: /Master Hari Libur/i })).toBeVisible();

		await page.getByRole('button', { name: /Tambah Libur/i }).click();
		await expect(page.getByRole('heading', { name: 'Tambah Hari Libur' })).toBeVisible();
		await page.locator('#hl_tanggal').fill('2027-01-01');
		await page.locator('#hl_nama').fill('[E2E] Libur Uji');
		await page.locator('#hl_jenis').selectOption('cuti_bersama');
		await page.getByRole('button', { name: /^Simpan$/ }).click();
		await expect(page.getByRole('heading', { name: 'Tambah Hari Libur' })).toBeHidden();

		const row = page.locator('tr', { hasText: '[E2E] Libur Uji' });
		await expect(row).toBeVisible();
		await expect(row).toContainText('Cuti Bersama');
		await expect(row).toContainText('Manual');
		await expect(row).toContainText('Aktif');

		// Edit mengubah baris dan tetap manual.
		await row.getByRole('button', { name: /Edit/i }).click();
		await expect(page.getByRole('heading', { name: 'Edit Hari Libur' })).toBeVisible();
		await page.locator('#hl_nama').fill('[E2E] Libur Uji Revisi');
		await page.getByRole('button', { name: /^Simpan$/ }).click();
		await expect(page.getByRole('heading', { name: 'Edit Hari Libur' })).toBeHidden();
		await expect(page.locator('tr', { hasText: '[E2E] Libur Uji Revisi' })).toBeVisible();

		// Toggle nonaktif -> aktif.
		const editedRow = page.locator('tr', { hasText: '[E2E] Libur Uji Revisi' });
		await editedRow.getByRole('button', { name: /Nonaktifkan/i }).click();
		await expect(page.locator('tr', { hasText: '[E2E] Libur Uji Revisi' })).toContainText(
			'Nonaktif'
		);
		await page
			.locator('tr', { hasText: '[E2E] Libur Uji Revisi' })
			.getByRole('button', { name: /Aktifkan/i })
			.click();
		await expect(page.locator('tr', { hasText: '[E2E] Libur Uji Revisi' })).toContainText('Aktif');

		// Hapus.
		await page
			.locator('tr', { hasText: '[E2E] Libur Uji Revisi' })
			.getByRole('button', { name: /Hapus/i })
			.click();
		await expect(page.getByRole('heading', { name: 'Hapus Hari Libur' })).toBeVisible();
		await page.getByRole('button', { name: /Ya, Hapus Data/i }).click();
		await expect(page.locator('tr', { hasText: '[E2E] Libur Uji Revisi' })).toHaveCount(0);
	});

	test('Dashboard menampilkan banner tahun tanpa libur untuk admin', async ({ page }) => {
		await ensure2027Empty(page);
		await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
		const alert = page.getByRole('alert').filter({ hasText: 'Data hari libur tahun' });
		await expect(alert).toBeVisible();
		await expect(alert).toContainText('2027');
		await expect(alert.getByRole('link', { name: /Kelola Hari Libur/i })).toHaveAttribute(
			'href',
			'/master-hari-libur'
		);
	});

	test('DynamicCutiForm menampilkan peringatan tahun 2027 untuk admin', async ({ page }) => {
		await cleanupE2EHolidays(page);
		await ensure2027Empty(page);
		await page.goto('/cuti/tambah', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: /Tambah Pengajuan Cuti/i })).toBeVisible();
		await page.locator('#jenis_cuti_id').selectOption({ label: 'Cuti Tahunan' });
		await pilihRentangKalender(page, '2027-02-01', '2027-02-03');

		const alert = page.getByRole('alert').filter({ hasText: 'Data hari libur' });
		await expect(alert).toBeVisible();
		await expect(alert).toContainText('tahun 2027');
		await expect(alert.getByRole('button', { name: /Sync Hari Libur/i })).toBeVisible();
		await expect(alert.getByRole('link', { name: /Kelola Hari Libur/i })).toHaveAttribute(
			'href',
			'/master-hari-libur'
		);
	});

	test('kalender tanggal menandai libur dan memuat batas Desember–Januari', async ({ page }) => {
		await cleanupE2EHolidays(page);
		await ensure2027Empty(page);

		const natal = await page.request.post('/api/v1/hari-libur', {
			data: {
				tanggal: '2026-12-25',
				nama: '[E2E] Hari Raya Natal',
				jenis: 'nasional'
			}
		});
		expect(natal.ok()).toBeTruthy();
		const tahunBaru = await page.request.post('/api/v1/hari-libur', {
			data: {
				tanggal: '2027-01-01',
				nama: '[E2E] Tahun Baru 2027',
				jenis: 'nasional'
			}
		});
		expect(tahunBaru.ok()).toBeTruthy();

		await page.goto('/cuti/tambah', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: /Tambah Pengajuan Cuti/i })).toBeVisible();
		await page.getByLabel('Pilih tahun').selectOption('2026');
		await page.getByLabel('Pilih bulan').selectOption('11');

		const natalCell = page.locator('[data-date="2026-12-25"]');
		await expect(natalCell).toHaveAttribute('data-holiday', 'nasional');
		await expect(page.getByTestId('month-holidays')).toContainText('[E2E] Hari Raya Natal');
		// Grid Desember juga menampilkan 1 Januari 2027 dari tahun berikutnya.
		const tahunBaruCell = page.locator('[data-date="2027-01-01"]');
		await expect(tahunBaruCell).toBeVisible();
		await expect(tahunBaruCell).toHaveAttribute('data-holiday', 'nasional');

		await page.locator('#jenis_cuti_id').selectOption({ label: 'Cuti Tahunan' });
		await pilihTanggalKalender(page, '2026-12-24');
		await pilihTanggalKalender(page, '2026-12-28');
		await expect(page.getByTestId('range-summary')).toContainText('24 Des 2026 – 28 Des 2026');
		await expect(page.getByText('2 (DUA) HARI KERJA')).toBeVisible();
	});
});
