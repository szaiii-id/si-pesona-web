import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '$lib/api/client';
import { instansiService, instansiLogoUrl } from './instansiService';
import type { Instansi } from '$lib/types/instansi';

vi.mock('$lib/api/client', () => ({
	BASE_URL: 'http://api.example/api/v1',
	apiClient: {
		get: vi.fn(),
		put: vi.fn(),
		post: vi.fn(),
		upload: vi.fn(),
		delete: vi.fn()
	}
}));

const instansi: Instansi = {
	id: 1,
	pemprov: 'PEMERINTAH',
	dinas: 'DINAS',
	alamat: 'Alamat',
	telepon: '123',
	website: 'https://example.go.id',
	email: 'a@example.go.id',
	kota: 'Kota',
	kode_klasifikasi_surat: '800',
	kode_instansi_surat: 'Dispar',
	pejabat_atas_jabatan: 'Gubernur Kalimantan Selatan / Sekretaris Daerah',
	pejabat_atas_nama: '',
	pejabat_atas_pangkat: '',
	pejabat_atas_nip: '',
	formulir_kepada: 'Yth. GUBERNUR KALIMANTAN SELATAN',
	formulir_cq: 'Cq. Kepala BKD Prov. Kalsel',
	formulir_kota_tujuan: 'Banjarbaru',
	kode_klasifikasi_spt: '000.1.2.3',
	spt_nomor_awal: 1000,
	spt_ditetapkan_di: 'Banjarbaru',
	spt_penandatangan_label: 'KEPALA DINAS',
	spt_penandatangan_nama: 'Pejabat Contoh',
	spt_penandatangan_pangkat: 'Pembina',
	spt_penandatangan_nip: '197001011990031001',
	judul_sppd: 'SPD',
	tampilkan_pangkat_pa_sppd: false,
	teks_perhatian_sppd: '',
	pa_label: 'Pengguna Anggaran',
	ppk_label: 'PPK-SKPD',
	bendahara_pegawai_id: null,
	bendahara_nama: '',
	bendahara_nip: '',
	pptk_pegawai_id: null,
	pptk_nama: '',
	pptk_nip: '',
	has_logo: true,
	is_default_logo: false,
	logo_updated_at: '2026-12-30T10:00:00Z',
	updated_at: '2026-12-30T09:00:00Z'
};

describe('Instansi Service', () => {
	beforeEach(() => vi.clearAllMocks());

	it('get memanggil endpoint pengaturan instansi', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce(instansi);
		const result = await instansiService.get();
		expect(apiClient.get).toHaveBeenCalledWith('/pengaturan/instansi');
		expect(result).toEqual(instansi);
	});

	it('update memanggil PUT dengan data', async () => {
		const payload = {
			pemprov: 'PEMERINTAH',
			dinas: 'DINAS',
			alamat: 'Alamat',
			telepon: '123',
			website: '',
			email: '',
			kota: 'Kota',
			kode_klasifikasi_surat: '800',
			kode_instansi_surat: 'Dispar',
			pejabat_atas_jabatan: 'Gubernur Kalimantan Selatan / Sekretaris Daerah',
			pejabat_atas_nama: 'Gubernur Kalsel',
			pejabat_atas_pangkat: 'Pembina Utama',
			pejabat_atas_nip: '196812251998031004',
			formulir_kepada: 'Yth. GUBERNUR KALIMANTAN SELATAN',
			formulir_cq: 'Cq. Kepala BKD Prov. Kalsel',
			formulir_kota_tujuan: 'Banjarbaru',
			kode_klasifikasi_spt: '000.1.2.3',
			spt_nomor_awal: 1000,
			spt_ditetapkan_di: 'Banjarbaru',
			spt_penandatangan_label: 'KEPALA DINAS',
			spt_penandatangan_nama: 'Pejabat Contoh',
			spt_penandatangan_pangkat: 'Pembina',
			spt_penandatangan_nip: '197001011990031001',
			judul_sppd: 'SPD',
			tampilkan_pangkat_pa_sppd: false,
			teks_perhatian_sppd: '',
			pa_label: 'Pengguna Anggaran',
			ppk_label: 'PPK-SKPD',
			bendahara_pegawai_id: null,
			bendahara_nama: '',
			bendahara_nip: '',
			pptk_pegawai_id: null,
			pptk_nama: '',
			pptk_nip: ''
		};
		vi.mocked(apiClient.put).mockResolvedValueOnce(instansi);
		await instansiService.update(payload);
		expect(apiClient.put).toHaveBeenCalledWith('/pengaturan/instansi', payload);
	});

	it('uploadLogo mengirim multipart field logo', async () => {
		const file = new File(['x'], 'logo.png', { type: 'image/png' });
		vi.mocked(apiClient.upload).mockResolvedValueOnce(instansi);
		await instansiService.uploadLogo(file);
		const [endpoint, form] = vi.mocked(apiClient.upload).mock.calls[0];
		expect(endpoint).toBe('/pengaturan/instansi/logo');
		expect(form).toBeInstanceOf(FormData);
		expect(form.get('logo')).toBeInstanceOf(File);
	});

	it('deleteLogo memanggil DELETE endpoint logo', async () => {
		vi.mocked(apiClient.delete).mockResolvedValueOnce({ ...instansi, has_logo: false });
		await instansiService.deleteLogo();
		expect(apiClient.delete).toHaveBeenCalledWith('/pengaturan/instansi/logo');
	});

	it('listKopSnapshots dan backfillKopSnapshots memakai endpoint admin snapshot', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			data: [
				{
					id: 1,
					captured_at: '2027-01-02T10:00:00Z',
					nama_instansi: 'DINAS',
					dinas: 'DINAS',
					pemprov: 'PEMERINTAH',
					kota: 'Kota',
					has_logo: true,
					source_reason: 'publish',
					document_count: 3
				}
			],
			legacy_unpinned_count: 2
		});
		const list = await instansiService.listKopSnapshots();
		expect(apiClient.get).toHaveBeenCalledWith('/pengaturan-instansi/kop-snapshots');
		expect(list.legacy_unpinned_count).toBe(2);

		vi.mocked(
			(apiClient as unknown as { post: ReturnType<typeof vi.fn> }).post
		).mockResolvedValueOnce({
			total: 2
		});
		const backfill = await instansiService.backfillKopSnapshots();
		expect(backfill.total).toBe(2);
	});

	it('instansiLogoUrl menyertakan versi cache busting', () => {
		expect(instansiLogoUrl(instansi)).toBe(
			'http://api.example/api/v1/pengaturan/instansi/logo?v=' +
				encodeURIComponent('2026-12-30T10:00:00Z')
		);
		expect(instansiLogoUrl({ ...instansi, has_logo: false })).toBe('');
		expect(instansiLogoUrl(null)).toBe('');
	});
});
