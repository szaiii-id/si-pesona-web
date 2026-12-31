import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, clearSession } from './helpers';

const adminSummary = {
	total_pegawai: 3,
	total_pengajuan: 4,
	per_jenis: [
		{ jenis_cuti_id: 1, kode: 'TAHUNAN', nama: 'Cuti Tahunan', jumlah: 3 },
		{ jenis_cuti_id: 2, kode: 'SAKIT', nama: 'Cuti Sakit', jumlah: 1 }
	]
};

const adminEvents = [
	{
		event_key: 'pengajuan-1',
		id: 1,
		pegawai_id: 10,
		nama: 'Budi Santoso',
		nip: '199001012020011001',
		jabatan: 'Guru',
		satuan_kerja: 'SMA Negeri 1 Contoh',
		jenis_cuti_id: 1,
		jenis_cuti_kode: 'TAHUNAN',
		jenis_cuti_nama: 'Cuti Tahunan',
		tanggal_mulai: '2026-12-10',
		tanggal_selesai: '2026-12-12',
		durasi_nilai: 3,
		satuan_durasi: 'hari_kerja',
		status: 'aktif',
		is_milik_sendiri: false
	},
	{
		event_key: 'pengajuan-2',
		id: 2,
		pegawai_id: 11,
		nama: 'Siti Aminah',
		nip: '199001012020011002',
		jabatan: 'Guru',
		satuan_kerja: 'SMA Negeri 1 Contoh',
		jenis_cuti_id: 2,
		jenis_cuti_kode: 'SAKIT',
		jenis_cuti_nama: 'Cuti Sakit',
		tanggal_mulai: '2026-12-10',
		tanggal_selesai: '2026-12-10',
		durasi_nilai: 1,
		satuan_durasi: 'hari_kalender',
		status: 'aktif',
		is_milik_sendiri: false
	},
	{
		event_key: 'pengajuan-3',
		id: 3,
		pegawai_id: 12,
		nama: 'Andi Wijaya',
		nip: '199001012020011003',
		jabatan: 'Guru',
		satuan_kerja: 'SMP Negeri 2 Contoh',
		jenis_cuti_id: 3,
		jenis_cuti_kode: 'BESAR',
		jenis_cuti_nama: 'Cuti Besar',
		tanggal_mulai: '2026-12-10',
		tanggal_selesai: '2026-12-10',
		durasi_nilai: 1,
		satuan_durasi: 'bulan',
		status: 'aktif',
		is_milik_sendiri: false
	}
];

const pegawaiEvents = [
	{
		event_key: 'rekan-1',
		nama: 'Budi Santoso',
		satuan_kerja: 'SMA Negeri 1 Contoh',
		jenis_cuti_kode: 'CUTI',
		jenis_cuti_nama: 'Cuti',
		tanggal_mulai: '2026-12-10',
		tanggal_selesai: '2026-12-10',
		is_milik_sendiri: false
	},
	{
		event_key: 'pengajuan-9',
		id: 9,
		pegawai_id: 1,
		nama: 'Siti Aminah',
		nip: '199001012020011001',
		jabatan: 'Guru',
		satuan_kerja: 'SMA Negeri 1 Contoh',
		jenis_cuti_id: 2,
		jenis_cuti_kode: 'SAKIT',
		jenis_cuti_nama: 'Cuti Sakit',
		tanggal_mulai: '2026-12-10',
		tanggal_selesai: '2026-12-10',
		durasi_nilai: 1,
		satuan_durasi: 'hari_kalender',
		status: 'aktif',
		is_milik_sendiri: true
	}
];

async function mockHolidayRoutes(page: Page) {
	await page.route('**/api/v1/hari-libur**', async (route) => {
		const url = new URL(route.request().url());
		if (!url.pathname.endsWith('/hari-libur')) {
			await route.continue();
			return;
		}
		const tahun = url.searchParams.get('tahun');
		const data =
			tahun === '2026'
				? [
						{
							id: 1,
							tanggal: '2026-12-25',
							nama: 'Hari Raya Natal',
							jenis: 'nasional',
							sumber: 'manual',
							is_aktif: true
						}
					]
				: tahun === '2027'
					? [
							{
								id: 2,
								tanggal: '2027-01-01',
								nama: 'Tahun Baru 2027',
								jenis: 'nasional',
								sumber: 'manual',
								is_aktif: true
							}
						]
					: [];
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({ status: 200, message: 'ok', data })
		});
	});
}

test.describe('E2E: Kalender Cuti', () => {
	test('desktop bulanan: batas Desember–Januari, ringkasan bulan aktif, +N lainnya, panel detail', async ({
		page
	}) => {
		await clearSession(page);
		await loginAsAdmin(page);
		await mockHolidayRoutes(page);
		const requests: string[] = [];
		await page.route('**/api/v1/cuti/kalender**', async (route) => {
			requests.push(route.request().url());
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({
					status: 200,
					message: 'ok',
					data: {
						mulai: '2026-11-30',
						selesai: '2027-01-10',
						summary: adminSummary,
						events: adminEvents
					}
				})
			});
		});

		await page.getByRole('link', { name: /^Kalender Cuti$/i }).click();
		await expect(page.getByRole('heading', { name: /^Kalender Cuti$/i })).toBeVisible();
		await expect(page.getByTestId('month-view')).toBeVisible();
		await expect(page.getByTestId('summary-total-pegawai')).toHaveText('3');
		await expect(page.getByTestId('summary-total-pengajuan')).toHaveText('4');
		await expect(page.getByTestId('summary-per-jenis')).toContainText('Cuti Tahunan: 3');
		await expect(page.getByLabel('Filter jenis cuti')).toBeVisible();

		await page.getByLabel('Pilih tahun').selectOption('2026');
		await page.getByLabel('Pilih bulan').selectOption('11');
		await expect.poll(() => requests.some((url) => url.includes('bulan=2026-12'))).toBe(true);
		const req = requests.find((url) => url.includes('bulan=2026-12'))!;
		expect(req).toContain('mulai=2026-11-30');
		expect(req).toContain('selesai=2027-01-10');

		const date10 = page.locator('[data-date="2026-12-10"]');
		await expect(date10).toContainText('+1 lainnya');
		await expect(page.locator('[data-date="2026-12-25"]')).toHaveAttribute(
			'data-holiday',
			'nasional'
		);
		await expect(page.locator('[data-date="2027-01-01"]')).toHaveAttribute(
			'data-holiday',
			'nasional'
		);

		await date10.click();
		const detail = page.getByTestId('day-detail');
		await expect(detail).toContainText('Kamis, 10 Desember 2026');
		await expect(detail).toContainText('Budi Santoso');
		await expect(detail).toContainText('Siti Aminah');
		await expect(detail).toContainText('Andi Wijaya');
		await expect(detail.getByRole('link', { name: /Lihat detail cuti/i })).toHaveCount(3);
	});

	test('mobile default agenda dan toggle ke tampilan bulan', async ({ page }) => {
		await clearSession(page);
		await loginAsAdmin(page);
		await mockHolidayRoutes(page);
		await page.route('**/api/v1/cuti/kalender**', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({
					status: 200,
					message: 'ok',
					data: {
						mulai: '2026-11-30',
						selesai: '2027-01-10',
						summary: adminSummary,
						events: adminEvents
					}
				})
			});
		});

		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/cuti/kalender', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: /^Kalender Cuti$/i })).toBeVisible();
		await expect(page.getByTestId('agenda-view')).toBeVisible();
		await expect(page.getByTestId('month-view')).toHaveCount(0);
		await expect(page.getByTestId('agenda-view')).toContainText('Kamis, 10 Desember 2026');

		await page.getByRole('button', { name: 'Bulan', exact: true }).click();
		await expect(page.getByTestId('month-view')).toBeVisible();
	});

	test('role pegawai: data rekan netral tanpa filter jenis dan tanpa tautan detail rekan', async ({
		page
	}) => {
		const fakeUser = {
			id: 1,
			pegawai_id: 1,
			nip: '199001012020011001',
			nama: 'Siti Aminah',
			role: 'pegawai',
			is_active: true,
			must_change_password: false
		};
		const envelope = (data: unknown) => JSON.stringify({ status: 200, message: 'ok', data });
		const fulfillJson = (route: any, data: unknown) =>
			route.fulfill({ status: 200, contentType: 'application/json', body: envelope(data) });

		await clearSession(page);
		await page.route('**/api/v1/auth/login', (route) =>
			fulfillJson(route, {
				access_token: 'fake-access',
				refresh_token: 'fake-refresh',
				token_type: 'Bearer',
				expires_in: 900,
				user: fakeUser
			})
		);
		await page.route('**/api/v1/auth/me', (route) => fulfillJson(route, fakeUser));
		await page.route('**/api/v1/auth/refresh', (route) =>
			fulfillJson(route, {
				access_token: 'fake-access',
				refresh_token: 'fake-refresh',
				token_type: 'Bearer',
				expires_in: 900
			})
		);
		await page.route('**/api/v1/satker', (route) =>
			fulfillJson(route, [
				{
					id: 1,
					nama_satuan_kerja: 'SMA Negeri 1 Contoh',
					alias: null,
					parent_id: null,
					parent_nama: null,
					parent_alias: null,
					child_count: 0,
					pegawai_count: 10,
					created_at: '',
					updated_at: ''
				}
			])
		);
		await page.route('**/api/v1/jenis-cuti', (route) =>
			fulfillJson(route, [
				{
					id: 1,
					kode: 'TAHUNAN',
					nama: 'Cuti Tahunan',
					keterangan: '',
					is_active: true,
					kuota: [],
					created_at: '',
					updated_at: ''
				}
			])
		);
		await mockHolidayRoutes(page);
		let calendarRequestUrl = '';
		await page.route('**/api/v1/cuti/kalender**', (route) => {
			calendarRequestUrl = route.request().url();
			return fulfillJson(route, {
				mulai: '2026-11-30',
				selesai: '2027-01-10',
				summary: { total_pegawai: 2, total_pengajuan: 3 },
				events: pegawaiEvents
			});
		});

		await page.goto('/login', { waitUntil: 'domcontentloaded' });
		await page.locator('input#nip, input[name="nip"]').first().fill(fakeUser.nip);
		await page.locator('input#password, input[type="password"]').first().fill('sipesona01');
		await page.getByRole('button', { name: /^Masuk$/i }).click();
		await page.waitForURL(/\/dashboard/, { timeout: 30000 });

		await page.getByRole('link', { name: /^Kalender Cuti$/i }).click();
		await expect(page.getByRole('heading', { name: /^Kalender Cuti$/i })).toBeVisible();
		await expect(page.getByTestId('summary-total-pegawai')).toHaveText('2');
		await expect(page.getByLabel('Filter jenis cuti')).toHaveCount(0);
		await expect(page.getByTestId('summary-per-jenis')).toHaveCount(0);
		await expect(page.getByPlaceholder('Cari nama pegawai...')).toBeVisible();
		expect(calendarRequestUrl).not.toContain('jenis_cuti_id=');

		await page.locator('[data-date="2026-12-10"]').click();
		const detail = page.getByTestId('day-detail');
		const rekanCard = detail.locator('article[data-event-key="rekan-1"]');
		await expect(rekanCard).toContainText('Budi Santoso');
		await expect(rekanCard).toContainText('Cuti');
		await expect(rekanCard).toHaveClass(/bg-slate-50\/70/);
		await expect(rekanCard.getByRole('link')).toHaveCount(0);
		await expect(detail.getByRole('link', { name: /Lihat detail cuti/i })).toHaveCount(1);
		await expect(detail.getByRole('link', { name: /Lihat detail cuti/i })).toHaveAttribute(
			'href',
			'/cuti/9'
		);
	});
});
