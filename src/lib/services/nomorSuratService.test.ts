import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, triggerDownload } from '$lib/api/client';
import { nomorSuratService } from './nomorSuratService';
import type { NomorSurat } from '$lib/types/nomorSurat';

vi.mock('$lib/api/client', () => ({
	apiClient: {
		get: vi.fn(),
		post: vi.fn(),
		put: vi.fn(),
		delete: vi.fn(),
		upload: vi.fn(),
		download: vi.fn()
	},
	triggerDownload: vi.fn()
}));

const item: NomorSurat = {
	id: 1,
	jenis_id: 1,
	jenis_kode: 'nota_dinas',
	jenis_nama: 'Nota Dinas',
	tahun: 2026,
	nomor_urut: 12,
	nomor_urut_formatted: '0012',
	kode_klasifikasi: '800',
	kode_instansi: 'DISPAR',
	nomor_lengkap: '800/12/DISPAR/2026',
	tanggal_surat: '2026-01-15',
	perihal: 'Koordinasi',
	bidang_nama: 'Sekretariat',
	pengaju_pegawai_id: null,
	pengaju_nama: 'Pengaju',
	keterangan: '',
	source_type: 'standalone',
	source_id: null,
	status: 'terbit',
	alasan_batal: '',
	lampiran_nama_asli: null,
	lampiran_mime: null,
	lampiran_ukuran: null,
	lampiran_ada: false,
	created_by: 1,
	updated_by: 1,
	created_at: '2026-01-15 08:00:00',
	updated_at: '2026-01-15 08:00:00'
};

describe('nomorSuratService', () => {
	beforeEach(() => vi.clearAllMocks());

	it('list dan listJenis memanggil endpoint serta query filter', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			data: [item],
			pagination: { page: 2, limit: 10, total: 11, total_pages: 2 }
		});
		await nomorSuratService.list('nota_dinas', {
			tahun: 2026,
			bulan: 1,
			status: 'terbit',
			q: 'koordinasi',
			page: 2,
			limit: 10
		});
		expect(apiClient.get).toHaveBeenCalledWith(
			'/nomor-surat/nota_dinas?tahun=2026&bulan=1&status=terbit&q=koordinasi&page=2&limit=10',
			{ customFetch: undefined }
		);

		vi.mocked(apiClient.get).mockResolvedValueOnce({ data: [] });
		await nomorSuratService.listJenis();
		expect(apiClient.get).toHaveBeenCalledWith('/jenis-surat', { customFetch: undefined });
	});

	it('nextNumber, create, update, terbit, batal, dan hapus memakai endpoint tepat', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			jenis_kode: 'nota_dinas',
			tahun: 2026,
			mode_penomoran: 'auto',
			nomor_urut: 13,
			nomor_lengkap: '800/13/DISPAR/2026',
			kode_klasifikasi: '800',
			kode_instansi: 'DISPAR'
		});
		await nomorSuratService.nextNumber('nota_dinas', '2026-01-15');
		expect(apiClient.get).toHaveBeenCalledWith(
			'/nomor-surat/nota_dinas/next-number?tanggal=2026-01-15'
		);

		const payload = {
			tanggal_surat: '2026-01-15',
			perihal: 'Uji',
			bidang_nama: '',
			pengaju_nama: '',
			keterangan: '',
			kode_klasifikasi: '',
			alasan_audit: ''
		};
		vi.mocked(apiClient.post).mockResolvedValueOnce(item);
		await nomorSuratService.create('nota_dinas', payload);
		expect(apiClient.post).toHaveBeenCalledWith('/nomor-surat/nota_dinas', payload);

		vi.mocked(apiClient.put).mockResolvedValueOnce(item);
		await nomorSuratService.update('nota_dinas', 1, payload);
		expect(apiClient.put).toHaveBeenCalledWith('/nomor-surat/nota_dinas/1', payload);

		vi.mocked(apiClient.post).mockResolvedValueOnce(item);
		await nomorSuratService.publish('nota_dinas', 1);
		expect(apiClient.post).toHaveBeenCalledWith('/nomor-surat/nota_dinas/1/terbitkan', {});

		vi.mocked(apiClient.post).mockResolvedValueOnce(item);
		await nomorSuratService.cancel('nota_dinas', 1, 'Salah');
		expect(apiClient.post).toHaveBeenCalledWith('/nomor-surat/nota_dinas/1/batal', {
			alasan_batal: 'Salah'
		});

		vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined);
		await nomorSuratService.delete('nota_dinas', 1);
		expect(apiClient.delete).toHaveBeenCalledWith('/nomor-surat/nota_dinas/1');
	});

	it('upload, download, hapus lampiran, dan export', async () => {
		const file = new File(['%PDF-1.4'], 'lampiran.pdf', { type: 'application/pdf' });
		vi.mocked(apiClient.upload).mockResolvedValueOnce(item);
		await nomorSuratService.uploadLampiran('nota_dinas', 1, file);
		expect(apiClient.upload).toHaveBeenCalledWith(
			'/nomor-surat/nota_dinas/1/lampiran',
			expect.any(FormData)
		);

		vi.mocked(apiClient.download).mockResolvedValueOnce({ blob: new Blob(['x']), filename: null });
		await nomorSuratService.downloadLampiran('nota_dinas', 1);
		expect(apiClient.download).toHaveBeenCalledWith('/nomor-surat/nota_dinas/1/lampiran');

		vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined);
		await nomorSuratService.deleteLampiran('nota_dinas', 1);
		expect(apiClient.delete).toHaveBeenCalledWith('/nomor-surat/nota_dinas/1/lampiran');

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['x']),
			filename: 'Nota_Dinas_2026.xlsx'
		});
		await nomorSuratService.exportExcel('nota_dinas', 2026, true);
		expect(apiClient.download).toHaveBeenCalledWith(
			'/nomor-surat/nota_dinas/export/excel?tahun=2026&include_batal=true'
		);
		expect(triggerDownload).toHaveBeenCalled();
	});
});
