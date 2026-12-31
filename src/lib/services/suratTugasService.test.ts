import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, triggerDownload } from '$lib/api/client';
import { suratTugasService } from './suratTugasService';
import type { SuratTugas, SuratTugasPayload } from '$lib/types/suratTugas';

vi.mock('$lib/api/client', () => ({
	apiClient: {
		get: vi.fn(),
		post: vi.fn(),
		put: vi.fn(),
		delete: vi.fn(),
		download: vi.fn()
	},
	triggerDownload: vi.fn()
}));

const baseItem: SuratTugas = {
	id: 1,
	tahun_surat: 2026,
	nomor_urut: 1100,
	nomor_surat: '000.1.2.3/1100/DISPAR/2026',
	tanggal_surat: '2026-02-02',
	perihal: 'Rapat Koordinasi',
	dasar: ['Dasar 1'],
	untuk: 'Mengikuti rapat',
	tujuan_daerah: 'Surabaya',
	tempat_tujuan: 'Aula Dinas',
	tanggal_mulai: '2026-02-03',
	tanggal_selesai: '2026-02-04',
	pengaju_nama: 'Kepala Bidang',
	ditetapkan_di: 'Banjarbaru',
	penandatangan_label: 'KEPALA DINAS',
	penandatangan_nama: 'Pejabat',
	penandatangan_pangkat: 'Pembina',
	penandatangan_nip: '197001011990031001',
	paraf_hierarki: ['Kepala Bidang', 'Kepala Seksi'],
	peserta: [
		{
			id: 1,
			pegawai_id: 11,
			nama: 'Pegawai Satu',
			nip: '199001012020011001',
			jabatan: 'Analis',
			pangkat_golongan: 'Penata / III/c',
			urutan: 1
		}
	],
	created_at: '2026-02-02 09:00:00',
	updated_at: '2026-02-02 09:00:00'
};

const payload: SuratTugasPayload = {
	tanggal_surat: '2026-02-02',
	tahun_surat: 2026,
	nomor_urut: null,
	nomor_surat: '',
	auto_nomor: true,
	perihal: 'Rapat Koordinasi',
	dasar: ['Dasar 1'],
	untuk: 'Mengikuti rapat',
	tujuan_daerah: 'Surabaya',
	tempat_tujuan: 'Aula Dinas',
	tanggal_mulai: '2026-02-03',
	tanggal_selesai: '2026-02-04',
	pengaju_nama: 'Kepala Bidang',
	ditetapkan_di: 'Banjarbaru',
	penandatangan_label: 'KEPALA DINAS',
	penandatangan_nama: 'Pejabat',
	penandatangan_pangkat: 'Pembina',
	penandatangan_nip: '197001011990031001',
	paraf_hierarki: null,
	peserta: [{ pegawai_id: 11 }]
};

describe('suratTugasService', () => {
	beforeEach(() => vi.clearAllMocks());

	it('getAll membangun query filter dan pagination', async () => {
		const response = {
			data: [baseItem],
			pagination: { page: 2, limit: 10, total: 11, total_pages: 2 }
		};
		vi.mocked(apiClient.get).mockResolvedValueOnce(response);
		const result = await suratTugasService.getAll({ tahun: 2026, q: 'rapat', page: 2, limit: 10 });
		expect(apiClient.get).toHaveBeenCalledWith('/surat-tugas?tahun=2026&q=rapat&page=2&limit=10', {
			customFetch: undefined
		});
		expect(result).toEqual(response);
	});

	it('getById, create, update, delete memakai endpoint tepat', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce(baseItem);
		await suratTugasService.getById(1);
		expect(apiClient.get).toHaveBeenCalledWith('/surat-tugas/1', { customFetch: undefined });

		vi.mocked(apiClient.post).mockResolvedValueOnce(baseItem);
		await suratTugasService.create(payload);
		expect(apiClient.post).toHaveBeenCalledWith('/surat-tugas', payload);

		vi.mocked(apiClient.put).mockResolvedValueOnce(baseItem);
		await suratTugasService.update(1, payload);
		expect(apiClient.put).toHaveBeenCalledWith('/surat-tugas/1', payload);

		vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined);
		await suratTugasService.delete(1);
		expect(apiClient.delete).toHaveBeenCalledWith('/surat-tugas/1');
	});

	it('nextNomor dan defaults memakai query yang benar', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			tahun: 2026,
			nomor_urut: 1100,
			nomor_surat: '800/1100/DIS/2026'
		});
		await suratTugasService.nextNomor('2026-10-02');
		expect(apiClient.get).toHaveBeenCalledWith('/surat-tugas/next-nomor?tanggal=2026-10-02', {
			customFetch: undefined
		});
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			tahun: 2027,
			nomor_urut: 1100,
			nomor_surat: '800/1100/DIS/2027'
		});
		await suratTugasService.nextNomor('2026-10-02', 2027);
		expect(apiClient.get).toHaveBeenCalledWith(
			'/surat-tugas/next-nomor?tanggal=2026-10-02&tahun=2027',
			{ customFetch: undefined }
		);

		const defaults = {
			ditetapkan_di: 'Banjarbaru',
			penandatangan_label: 'KEPALA DINAS',
			penandatangan_nama: 'Pejabat',
			penandatangan_pangkat: 'Pembina',
			penandatangan_nip: '197001011990031001',
			paraf_hierarki: ['Kepala Bidang']
		};
		vi.mocked(apiClient.get).mockResolvedValueOnce(defaults);
		await suratTugasService.defaults(11);
		expect(apiClient.get).toHaveBeenCalledWith('/surat-tugas/defaults?pegawai_id=11', {
			customFetch: undefined
		});
	});

	it('cetak mengembalikan download docx/pdf tanpa trigger otomatis', async () => {
		const download = { blob: new Blob(['x']), filename: 'surat_perintah_tugas_1100.pdf' };
		vi.mocked(apiClient.download).mockResolvedValueOnce(download);
		const result = await suratTugasService.cetak(1, 'pdf');
		expect(apiClient.download).toHaveBeenCalledWith('/surat-tugas/1/cetak?format=pdf');
		expect(result).toEqual(download);
		expect(triggerDownload).not.toHaveBeenCalled();
	});

	it('exportExcel meneruskan filter tahun/q dan fallback nama file', async () => {
		const download = { blob: new Blob(['xls']), filename: null };
		vi.mocked(apiClient.download).mockResolvedValueOnce(download);
		await suratTugasService.exportExcel({ tahun: 2026, q: 'rapat' });
		expect(apiClient.download).toHaveBeenCalledWith('/surat-tugas/export?tahun=2026&q=rapat');
		expect(triggerDownload).toHaveBeenCalledWith(download.blob, 'register_spt_2026.xlsx');
	});
});
