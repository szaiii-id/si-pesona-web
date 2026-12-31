import { test, expect, type Page } from '@playwright/test';
import { clearSession } from './helpers';

const envelope = (data: unknown) => JSON.stringify({ status: 200, message: 'ok', data });

const instansi = {
	id: 1,
	pemprov: 'PEMERINTAH KABUPATEN E2E',
	dinas: 'DINAS PARIWISATA E2E',
	alamat: 'Jalan Contoh Nomor 1',
	telepon: '(0000) 123456',
	website: 'https://e2e.go.id',
	email: 'e2e@contoh.go.id',
	kota: 'Contoh',
	kode_klasifikasi_surat: '800.1.02',
	kode_instansi_surat: 'DISPAR',
	pejabat_atas_jabatan: 'Pejabat Atas',
	pejabat_atas_nama: '',
	pejabat_atas_nip: '',
	formulir_kepada: '',
	formulir_cq: '',
	formulir_kota_tujuan: '',
	kode_klasifikasi_spt: '000.1.2.3',
	spt_nomor_awal: 1000,
	spt_ditetapkan_di: 'Kertak Hanyar Kab. Banjar',
	spt_penandatangan_label: 'PENGGUNA ANGGARAN',
	spt_penandatangan_nama: 'Iwan Fitriady, S.H., M.H',
	spt_penandatangan_pangkat: 'Pembina Utama Madya/IV.d',
	spt_penandatangan_nip: '196812251998031004',
	has_logo: false,
	is_default_logo: false,
	updated_at: '2026-10-01 09:00:00'
};

const pegawai = {
	id: 11,
	nip: '199210142025211102',
	nama: 'Rizaldy Firdaus',
	gelar_depan: '',
	gelar_belakang: 'S.Pd',
	nama_panggilan: 'Rizaldy',
	status_pegawai_id: 1,
	status_pegawai: 'Aktif',
	pendidikan_akhir: 'S1',
	avatar_url: '',
	tgl_berhenti: null,
	created_at: '2026-01-01 09:00:00',
	updated_at: '2026-01-01 09:00:00'
};

const defaults = {
	ditetapkan_di: instansi.spt_ditetapkan_di,
	penandatangan_label: instansi.spt_penandatangan_label,
	penandatangan_nama: instansi.spt_penandatangan_nama,
	penandatangan_pangkat: instansi.spt_penandatangan_pangkat,
	penandatangan_nip: instansi.spt_penandatangan_nip,
	paraf_hierarki: ['Kepala Bidang Pengembangan Destinasi', 'Kasi Pembinaan Usaha Pariwisata']
};

function buatItemBaru() {
	return {
		id: 5,
		tahun_surat: 2026,
		kode_klasifikasi_spt: '000.1.2.3',
		nomor_urut: 1100,
		nomor_surat: '000.1.2.3/1100/DISPAR/2026',
		tanggal_surat: '2026-10-02',
		perihal: 'Koordinasi Sertifikasi Halal',
		dasar: ['DPA-SKPD Dinas Pariwisata Nomor 123 Tahun 2026'],
		untuk: 'Dalam Rangka Koordinasi dan Konsultasi',
		untuk_items: ['Dalam Rangka Koordinasi dan Konsultasi'],
		tujuan_daerah: 'Surabaya',
		tempat_tujuan: 'Dinas Kebudayaan dan Pariwisata Provinsi Jawa Timur, Kota Surabaya',
		tanggal_mulai: '2026-10-08',
		tanggal_selesai: '2026-10-10',
		pengaju_pegawai_id: 11,
		pengaju_nama: 'Rizaldy Firdaus S.Pd',
		pengaju_nip: '199210142025211102',
		ditetapkan_di: instansi.spt_ditetapkan_di,
		penandatangan_label: instansi.spt_penandatangan_label,
		penandatangan_nama: instansi.spt_penandatangan_nama,
		penandatangan_pangkat: instansi.spt_penandatangan_pangkat,
		penandatangan_nip: instansi.spt_penandatangan_nip,
		paraf_hierarki: defaults.paraf_hierarki,
		peserta: [
			{
				id: 1,
				pegawai_id: 11,
				nama: 'Rizaldy Firdaus S.Pd',
				nip: '199210142025211102',
				jabatan: 'Penata Layanan Operasional',
				pangkat_golongan: null,
				urutan: 1
			}
		],
		created_at: '2026-10-02 09:00:00',
		updated_at: '2026-10-02 09:00:00'
	};
}

async function setupFakeAuth(page: Page, role: 'admin' | 'pegawai') {
	const fakeUser = {
		id: 1,
		pegawai_id: role === 'admin' ? 1 : 11,
		nip: role === 'admin' ? '198001012005011001' : '199210142025211102',
		nama: role === 'admin' ? 'Admin E2E' : 'Rizaldy Firdaus',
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
	await page.route('**/api/v1/pengaturan/instansi', (route) =>
		route.fulfill({ status: 200, contentType: 'application/json', body: envelope(instansi) })
	);
	await page.route('**/api/v1/pegawai**', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: envelope({
				data: [pegawai],
				pagination: { page: 1, limit: 20, total: 1, total_pages: 1 }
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

test.describe('E2E: Surat Perintah Tugas', () => {
	test('admin tambah SPT lalu cetak Word/PDF dan export Excel', async ({ page }) => {
		await clearSession(page);
		await setupFakeAuth(page, 'admin');
		let payloadTerkirim: Record<string, unknown> | null = null;
		let detailDibuat = buatItemBaru();

		await page.route('**/api/v1/surat-tugas**', async (route) => {
			const req = route.request();
			const url = new URL(req.url());
			const path = url.pathname;
			if (req.method() === 'GET' && path.endsWith('/next-nomor')) {
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope({
						tahun: 2026,
						nomor_urut: 1100,
						nomor_surat: '000.1.2.3/1100/DISPAR/2026'
					})
				});
				return;
			}
			if (req.method() === 'GET' && path.endsWith('/defaults')) {
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope(defaults)
				});
				return;
			}
			if (req.method() === 'GET' && path.endsWith('/export')) {
				await route.fulfill({
					status: 200,
					headers: {
						'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
						'Content-Disposition': 'attachment; filename="register_spt_semua.xlsx"'
					},
					body: Buffer.from('xlsx-e2e')
				});
				return;
			}
			if (req.method() === 'GET' && /\/surat-tugas\/\d+\/cetak$/.test(path)) {
				const format = url.searchParams.get('format') === 'pdf' ? 'pdf' : 'docx';
				const filename = `surat_perintah_tugas_1100.${format}`;
				await route.fulfill({
					status: 200,
					headers: {
						'Content-Type':
							format === 'pdf'
								? 'application/pdf'
								: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
						'Content-Disposition': `attachment; filename="${filename}"`
					},
					body: Buffer.from(format === 'pdf' ? '%PDF-1.7 e2e' : 'docx-e2e')
				});
				return;
			}
			if (req.method() === 'POST' && path.endsWith('/surat-tugas')) {
				payloadTerkirim = req.postDataJSON() as Record<string, unknown>;
				detailDibuat = {
					...detailDibuat,
					perihal: String(payloadTerkirim.perihal ?? ''),
					dasar: (payloadTerkirim.dasar as string[]) ?? [],
					untuk: String(payloadTerkirim.untuk ?? ''),
					untuk_items: (payloadTerkirim.untuk_items as string[]) ?? [],
					tujuan_daerah: String(payloadTerkirim.tujuan_daerah ?? ''),
					tempat_tujuan: String(payloadTerkirim.tempat_tujuan ?? ''),
					pengaju_nama: String(payloadTerkirim.pengaju_nama ?? '')
				};
				await route.fulfill({
					status: 201,
					contentType: 'application/json',
					body: envelope(detailDibuat)
				});
				return;
			}
			if (req.method() === 'GET' && /\/surat-tugas\/\d+$/.test(path)) {
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope(detailDibuat)
				});
				return;
			}
			if (req.method() === 'GET' && path.endsWith('/surat-tugas')) {
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope({
						data: [detailDibuat],
						pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
					})
				});
				return;
			}
			await route.continue();
		});

		await page.getByRole('link', { name: /^Surat Perintah Tugas$/i }).click();
		await expect(page.getByRole('heading', { name: 'Surat Perintah Tugas' })).toBeVisible();
		await page.getByRole('link', { name: /Tambah SPT/i }).click();
		await expect(page.getByRole('heading', { name: 'Tambah Surat Perintah Tugas' })).toBeVisible();

		await expect(page.locator('#spt_tahun_surat')).toHaveValue(String(new Date().getFullYear()));
		await expect(page.locator('#spt_kode_klasifikasi_spt')).toHaveValue('000.1.2.3');
		await expect(page.locator('#spt_nomor_urut')).toHaveCount(0);
		await expect(page.locator('#spt_nomor_surat')).toHaveCount(0);
		await page.locator('#spt_tanggal_surat').fill('2026-10-02');
		await page.locator('#spt_perihal').fill('Koordinasi Sertifikasi Halal');
		await page.locator('#spt_dasar_0').fill('DPA-SKPD Dinas Pariwisata Nomor 123 Tahun 2026');

		await expect(page.getByRole('button', { name: /Rizaldy Firdaus/ })).toBeVisible();
		await page.getByRole('button', { name: /Rizaldy Firdaus/ }).click();

		await page.locator('#spt_tujuan_daerah').fill('Surabaya');
		await page
			.locator('#spt_tempat_tujuan')
			.fill('Dinas Kebudayaan dan Pariwisata Provinsi Jawa Timur, Kota Surabaya');
		await page.locator('#spt_tanggal_mulai').fill('2026-10-08');
		await page.locator('#spt_tanggal_selesai').fill('2026-10-10');
		await page.locator('#spt_untuk_0').fill('Dalam Rangka Koordinasi dan Konsultasi');
		await page.locator('#spt_pengaju_search').fill('Rizaldy');
		await expect(page.getByRole('button', { name: /Rizaldy.*Pilih/i })).toBeVisible();
		await page.getByRole('button', { name: /Rizaldy.*Pilih/i }).click();
		await expect(page.getByTestId('pengaju-terpilih')).toContainText('Rizaldy Firdaus S.Pd');

		await expect(page.getByTestId('spt-untuk-preview')).toHaveText(
			'Dalam Rangka Koordinasi dan Konsultasi pada Tanggal 8 s.d. 10 Oktober 2026 di Dinas Kebudayaan dan Pariwisata Provinsi Jawa Timur, Kota Surabaya.'
		);

		await page.getByRole('button', { name: 'Simpan SPT' }).click();
		await page.waitForURL(/\/surat-tugas\/5$/, { timeout: 30000 });
		await expect(page.getByRole('heading', { name: 'Detail Surat Perintah Tugas' })).toBeVisible();
		await expect(page.getByText('Koordinasi Sertifikasi Halal').first()).toBeVisible();
		expect(payloadTerkirim).toMatchObject({
			tahun_surat: new Date().getFullYear(),
			kode_klasifikasi_spt: '000.1.2.3',
			pengaju_pegawai_id: 11,
			pengaju_nama: 'Rizaldy Firdaus S.Pd',
			perihal: 'Koordinasi Sertifikasi Halal',
			untuk_items: ['Dalam Rangka Koordinasi dan Konsultasi'],
			tujuan_daerah: 'Surabaya',
			peserta: [{ pegawai_id: 11 }]
		});
		expect(payloadTerkirim).not.toHaveProperty('nomor_urut');
		expect(payloadTerkirim).not.toHaveProperty('nomor_surat');
		expect(payloadTerkirim).not.toHaveProperty('penandatangan_nama');

		const wordPromise = page.waitForEvent('download');
		await page.getByRole('button', { name: 'Cetak Word (.docx)' }).click();
		const wordDownload = await wordPromise;
		expect(wordDownload.suggestedFilename()).toBe('surat_perintah_tugas_1100.docx');

		const pdfPromise = page.waitForEvent('download');
		await page.getByRole('button', { name: 'Cetak PDF (.pdf)' }).click();
		const pdfDownload = await pdfPromise;
		expect(pdfDownload.suggestedFilename()).toBe('surat_perintah_tugas_1100.pdf');

		await page.getByRole('link', { name: 'Kembali ke Daftar SPT' }).click();
		await expect(page.getByRole('heading', { name: 'Surat Perintah Tugas' })).toBeVisible();
		const exportPromise = page.waitForEvent('download');
		await page.getByRole('button', { name: /Export Excel/i }).click();
		const exportDownload = await exportPromise;
		expect(exportDownload.suggestedFilename()).toBe('register_spt_semua.xlsx');
	});

	test('pegawai hanya dapat membaca SPT miliknya tanpa tombol mutasi', async ({ page }) => {
		await clearSession(page);
		await setupFakeAuth(page, 'pegawai');
		await page.route('**/api/v1/surat-tugas**', async (route) => {
			const req = route.request();
			const url = new URL(req.url());
			if (req.method() === 'GET' && /\/surat-tugas\/\d+$/.test(url.pathname)) {
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope(buatItemBaru())
				});
				return;
			}
			if (req.method() === 'GET' && url.pathname.endsWith('/surat-tugas')) {
				await route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: envelope({
						data: [buatItemBaru()],
						pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
					})
				});
				return;
			}
			await route.continue();
		});

		await page.getByRole('link', { name: /^Surat Perintah Tugas$/i }).click();
		await expect(page.getByRole('heading', { name: 'Surat Perintah Tugas' })).toBeVisible();
		await expect(page.getByText('Koordinasi Sertifikasi Halal')).toBeVisible();
		await expect(page.getByRole('link', { name: /Tambah SPT/i })).toHaveCount(0);
		await expect(page.getByRole('link', { name: 'Edit' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Hapus' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: /Export Excel/i })).toBeVisible();

		await page.getByRole('link', { name: 'Detail' }).click();
		await page.waitForURL(/\/surat-tugas\/5$/);
		await expect(page.getByRole('button', { name: 'Cetak Word (.docx)' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Cetak PDF (.pdf)' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Edit' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Hapus' })).toHaveCount(0);
	});
});
