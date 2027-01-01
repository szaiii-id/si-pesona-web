import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, triggerDownload } from '$lib/api/client';
import { sppdDokumenFilename, sppdService } from './sppdService';
import type { Sppd, SppdPayload } from '$lib/types/sppd';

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

const item: Sppd = {
	id: 1,
	nomor_surat_id: 2,
	surat_tugas_id: 3,
	pegawai_id: 4,
	pengaju_pegawai_id: null,
	tahun_surat: 2026,
	lembar_ke: '1',
	tanggal_dikeluarkan: '2026-01-10',
	tempat_dikeluarkan: 'Banjarbaru',
	pegawai_nama: 'Pegawai',
	pegawai_label_identitas: 'NIP',
	pegawai_nomor_identitas: '199001012020011001',
	pegawai_pangkat_golongan: null,
	pegawai_jabatan: 'Analis',
	pegawai_satuan_kerja: 'Dinas',
	pengaju_nama: 'Pengaju',
	pa_label: 'Pengguna Anggaran',
	pemberi_perintah: 'Kepala Dinas',
	tingkat_biaya: 'Tingkat III',
	perihal: 'Koordinasi',
	maksud: 'Koordinasi',
	alat_angkut: 'Pesawat',
	tempat_berangkat: 'Banjarbaru',
	tempat_tujuan: 'Jakarta',
	lokasi_tujuan_lengkap: 'Kantor',
	tanggal_berangkat: '2026-01-11',
	tanggal_kembali: '2026-01-12',
	lama_hari: 2,
	pengikut: [],
	pembebanan_skpd: 'Dinas',
	kode_sub_kegiatan: '1.01',
	nama_sub_kegiatan: 'Koordinasi',
	kode_rekening: '5.1.02',
	keterangan_lain: '',
	penandatangan_label: 'Pengguna Anggaran',
	penandatangan_nama: 'Pejabat',
	penandatangan_pangkat: null,
	penandatangan_nip: '197001011990031001',
	status: 'draft',
	alasan_batal: '',
	kode_klasifikasi: '800',
	tanggal_surat: '2026-01-10',
	nomor_urut: 1,
	nomor_lengkap: '800/1/DIS/2026',
	nomor_status: 'draft',
	created_by: 1,
	updated_by: 1,
	created_at: '2026-01-10 08:00:00',
	updated_at: '2026-01-10 08:00:00'
};

const payload: SppdPayload = {
	pegawai_id: 4,
	kode_klasifikasi: '800',
	perihal: 'Koordinasi',
	lembar_ke: '1',
	tanggal_surat: '2026-01-10',
	tanggal_dikeluarkan: '2026-01-10',
	tempat_dikeluarkan: 'Banjarbaru',
	pegawai_label_identitas: 'NIP',
	pegawai_pangkat_golongan: null,
	pengaju_nama: 'Pengaju',
	pa_label: 'Pengguna Anggaran',
	pemberi_perintah: 'Kepala Dinas',
	tingkat_biaya: 'Tingkat III',
	maksud: 'Koordinasi',
	alat_angkut: 'Pesawat',
	tempat_berangkat: 'Banjarbaru',
	tempat_tujuan: 'Jakarta',
	lokasi_tujuan_lengkap: 'Kantor',
	tanggal_berangkat: '2026-01-11',
	tanggal_kembali: '2026-01-12',
	pengikut: [],
	pembebanan_skpd: 'Dinas',
	kode_sub_kegiatan: '1.01',
	nama_sub_kegiatan: 'Koordinasi',
	kode_rekening: '5.1.02',
	keterangan_lain: '',
	penandatangan_label: 'Pengguna Anggaran',
	penandatangan_nama: 'Pejabat',
	penandatangan_pangkat: null,
	penandatangan_nip: '197001011990031001'
};

describe('sppdService', () => {
	beforeEach(() => vi.clearAllMocks());

	it('list dan getById memakai endpoint dan query filter', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			data: [item],
			pagination: { page: 2, limit: 10, total: 11, total_pages: 2 }
		});
		await sppdService.list({
			tahun: 2026,
			bulan: 1,
			status: 'draft',
			q: 'koordinasi',
			surat_tugas_id: 3,
			page: 2,
			limit: 10
		});
		expect(apiClient.get).toHaveBeenCalledWith(
			'/sppd?tahun=2026&bulan=1&status=draft&q=koordinasi&surat_tugas_id=3&page=2&limit=10',
			{ customFetch: undefined }
		);

		vi.mocked(apiClient.get).mockResolvedValueOnce(item);
		await sppdService.getById(1);
		expect(apiClient.get).toHaveBeenCalledWith('/sppd/1', { customFetch: undefined });
	});

	it('create, update, delete, status, dan generate from SPT memakai endpoint tepat', async () => {
		vi.mocked(apiClient.post).mockResolvedValueOnce(item);
		await sppdService.create(payload);
		expect(apiClient.post).toHaveBeenCalledWith('/sppd', payload);

		vi.mocked(apiClient.put).mockResolvedValueOnce(item);
		await sppdService.update(1, payload);
		expect(apiClient.put).toHaveBeenCalledWith('/sppd/1', payload);

		vi.mocked(apiClient.post).mockResolvedValueOnce(item);
		await sppdService.publish(1);
		expect(apiClient.post).toHaveBeenCalledWith('/sppd/1/terbitkan', {});

		vi.mocked(apiClient.post).mockResolvedValueOnce(item);
		await sppdService.finish(1);
		expect(apiClient.post).toHaveBeenCalledWith('/sppd/1/selesai');

		vi.mocked(apiClient.post).mockResolvedValueOnce(item);
		await sppdService.cancel(1, 'Salah');
		expect(apiClient.post).toHaveBeenCalledWith('/sppd/1/batal', { alasan_batal: 'Salah' });

		vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined);
		await sppdService.delete(1);
		expect(apiClient.delete).toHaveBeenCalledWith('/sppd/1');

		vi.mocked(apiClient.post).mockResolvedValueOnce({ data: [item], warnings: [] });
		await sppdService.generateFromSpt(3, { pegawai_ids: [4], alat_angkut: 'Pesawat' });
		expect(apiClient.post).toHaveBeenCalledWith('/surat-tugas/3/generate-sppd', {
			pegawai_ids: [4],
			alat_angkut: 'Pesawat'
		});
	});

	it('dokumen dan export memakai download dan fallback nama file', async () => {
		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['docx']),
			filename: null
		});
		await sppdService.dokumen(1, 'docx');
		expect(apiClient.download).toHaveBeenCalledWith('/sppd/1/dokumen?format=docx&lembar=1');

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['pdf']),
			filename: 'sppd_1-lembar-2.pdf'
		});
		await sppdService.dokumen(1, 'pdf', '2');
		expect(apiClient.download).toHaveBeenCalledWith('/sppd/1/dokumen?format=pdf&lembar=2');

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['pdf']),
			filename: null
		});
		await sppdService.dokumen(1, 'pdf', 'all');
		expect(apiClient.download).toHaveBeenCalledWith('/sppd/1/dokumen?format=pdf&lembar=all');
		expect(sppdDokumenFilename(7, 'docx', '1')).toBe('sppd_7.docx');
		expect(sppdDokumenFilename(7, 'pdf', '2')).toBe('sppd_7-lembar-2.pdf');
		expect(sppdDokumenFilename(7, 'pdf', 'all')).toBe('sppd_7-lengkap.pdf');

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['xlsx']),
			filename: 'SPPD_2026.xlsx'
		});
		await sppdService.exportExcel(2026, true);
		expect(apiClient.download).toHaveBeenCalledWith(
			'/sppd/export/excel?tahun=2026&include_batal=true'
		);
		expect(triggerDownload).toHaveBeenCalledWith(expect.any(Blob), 'SPPD_2026.xlsx');
	});
});
