import { test, expect, type Page } from '@playwright/test';
import { clearSession } from './helpers';

const baseItem = {
	id: 1,
	kategori: 'pengumuman',
	judul: '[E2E] Rapat Koordinasi Bulanan',
	deskripsi: 'Undangan rapat untuk seluruh kepala bidang.',
	catatan: 'Wajib membawa dokumen rapat.',
	pembuat: 'Admin Contoh',
	created_at: '2026-12-10 09:15:00',
	updated_at: '2026-12-10 09:15:00',
	lampiran: [
		{
			id: 11,
			informasi_id: 1,
			nama_asli: 'undangan.pdf',
			mime_type: 'application/pdf',
			ukuran: 1200,
			created_at: '2026-12-10 09:15:00'
		}
	]
};

const envelope = (data: unknown) => JSON.stringify({ status: 200, message: 'ok', data });

async function setupFakeAuth(page: Page, role: 'admin' | 'pegawai') {
	const fakeUser = {
		id: 1,
		pegawai_id: 1,
		nip: '199001012020011001',
		nama: role === 'admin' ? 'Admin Contoh' : 'Pegawai Contoh',
		role,
		is_active: true,
		must_change_password: false
	};
	await page.route('**/api/v1/auth/login', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: envelope({
				access_token: 'fake-access',
				refresh_token: 'fake-refresh',
				token_type: 'Bearer',
				expires_in: 900,
				user: fakeUser
			})
		})
	);
	await page.route('**/api/v1/auth/me', (route) =>
		route.fulfill({ status: 200, contentType: 'application/json', body: envelope(fakeUser) })
	);
	await page.route('**/api/v1/hari-libur/status**', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: envelope({
				sync_configured: false,
				tahun_berjalan: 2026,
				tahun_depan: 2027,
				jumlah_aktif_tahun_berjalan: 1,
				jumlah_aktif_tahun_depan: 1,
				status_sync: 'disabled',
				last_sync: null
			})
		})
	);
	await page.route('**/api/v1/auth/refresh', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: envelope({
				access_token: 'fake-access',
				refresh_token: 'fake-refresh',
				token_type: 'Bearer',
				expires_in: 900
			})
		})
	);
	await page.goto('/login', { waitUntil: 'domcontentloaded' });
	await page.locator('input#nip, input[name="nip"]').first().fill(fakeUser.nip);
	await page.locator('input#password, input[type="password"]').first().fill('sipesona01');
	await page.getByRole('button', { name: /^Masuk$/i }).click();
	await page.waitForURL(/\/dashboard/, { timeout: 30000 });
	return fakeUser;
}

test.describe('E2E: Papan Pengumuman & Perpustakaan', () => {
	test('pegawai dapat membaca pengumuman dan mengunduh lampiran tanpa aksi mutasi', async ({
		page
	}) => {
		await clearSession(page);
		await setupFakeAuth(page, 'pegawai');
		await page.route('**/api/v1/informasi**', async (route) => {
			const req = route.request();
			const url = new URL(req.url());
			if (req.method() === 'GET' && /\/lampiran\/\d+$/.test(url.pathname)) {
				await route.fulfill({
					status: 200,
					contentType: 'application/pdf',
					headers: { 'Content-Disposition': 'attachment; filename="undangan.pdf"' },
					body: Buffer.from('%PDF-1.4\ncontoh')
				});
				return;
			}
			if (req.method() === 'GET') {
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope({
						data: [baseItem],
						pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
					})
				});
				return;
			}
			await route.continue();
		});

		await page.getByRole('link', { name: /^Papan Pengumuman$/i }).click();
		await expect(page.getByRole('heading', { name: 'Papan Pengumuman' })).toBeVisible();
		await expect(page.getByText('[E2E] Rapat Koordinasi Bulanan')).toBeVisible();
		await expect(page.getByText(/Wajib membawa dokumen rapat/)).toBeVisible();
		await expect(page.getByText('undangan.pdf')).toBeVisible();
		await expect(page.getByRole('button', { name: /Tambah Dokumen/i })).toHaveCount(0);
		await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
		await expect(page.getByRole('button', { name: /^Hapus$/i })).toHaveCount(0);

		const downloadPromise = page.waitForEvent('download');
		await page.getByRole('button', { name: 'Unduh' }).click();
		const download = await downloadPromise;
		expect(download.suggestedFilename()).toBe('undangan.pdf');
	});

	test('admin dapat membuka form tambah dan mengirim metadata + lampiran', async ({ page }) => {
		await clearSession(page);
		await setupFakeAuth(page, 'admin');
		const createdItem = {
			...baseItem,
			id: 5,
			judul: '[E2E] Pengumuman Baru',
			deskripsi: 'Isi pengumuman baru',
			catatan: 'Catatan baru',
			lampiran: []
		};
		let createPayload: Record<string, unknown> | null = null;
		let uploadedFiles = 0;
		await page.route('**/api/v1/informasi**', async (route) => {
			const req = route.request();
			const url = new URL(req.url());
			if (req.method() === 'POST' && url.pathname.endsWith('/informasi')) {
				createPayload = req.postDataJSON() as Record<string, unknown>;
				await route.fulfill({
					status: 201,
					contentType: 'application/json',
					body: envelope(createdItem)
				});
				return;
			}
			if (req.method() === 'POST' && url.pathname.endsWith('/lampiran')) {
				uploadedFiles = req.postDataBuffer()?.byteLength ?? 0;
				await route.fulfill({
					status: 201,
					contentType: 'application/json',
					body: envelope([{ ...baseItem.lampiran[0], informasi_id: 5 }])
				});
				return;
			}
			if (req.method() === 'GET') {
				const hasCreated = createPayload !== null;
				const data = hasCreated
					? [{ ...createdItem, lampiran: [{ ...baseItem.lampiran[0], informasi_id: 5 }] }]
					: [];
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope({
						data,
						pagination: { page: 1, limit: 10, total: data.length, total_pages: data.length ? 1 : 0 }
					})
				});
				return;
			}
			await route.continue();
		});

		await page.getByRole('link', { name: /^Perpustakaan$/i }).click();
		await expect(page.getByRole('heading', { name: 'Perpustakaan' })).toBeVisible();
		await expect(page.getByRole('button', { name: /Tambah Dokumen/i })).toBeVisible();

		await page.getByRole('button', { name: /Tambah Dokumen/i }).click();
		await expect(page.getByRole('heading', { name: 'Tambah Dokumen' })).toBeVisible();
		await page.locator('#informasi_judul').fill('[E2E] Pengumuman Baru');
		await page.locator('#informasi_deskripsi').fill('Isi pengumuman baru');
		await page.locator('#informasi_catatan').fill('Catatan baru');
		await page.locator('#informasi_files').setInputFiles({
			name: 'panduan.pdf',
			mimeType: 'application/pdf',
			buffer: Buffer.from('%PDF-1.4\n')
		});
		await expect(page.getByText('panduan.pdf')).toBeVisible();
		await page.getByRole('button', { name: 'Simpan', exact: true }).click();

		await expect(page.getByRole('heading', { name: 'Tambah Dokumen' })).toBeHidden();
		await expect(page.getByText(/Dokumen berhasil ditambahkan/)).toBeVisible();
		await expect(page.getByText('[E2E] Pengumuman Baru')).toBeVisible();
		expect(createPayload).toMatchObject({
			kategori: 'perpustakaan',
			judul: '[E2E] Pengumuman Baru',
			deskripsi: 'Isi pengumuman baru',
			catatan: 'Catatan baru'
		});
		expect(uploadedFiles).toBeGreaterThan(0);
	});
});
