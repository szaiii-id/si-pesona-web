import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '$lib/api/client';
import { kwitansiService } from './kwitansiService';
import { sppdService } from './sppdService';
import { suratTugasService } from './suratTugasService';
import type { RincianBiayaResponse } from '$lib/types/perjalananDinas';
import type { Kwitansi } from '$lib/types/kwitansi';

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

const rincian: RincianBiayaResponse = {
	id: 1,
	sppd_id: 2,
	kwitansi_id: null,
	tanggal_lampiran: '2026-01-20',
	total_biaya: 150000,
	uang_dibayar_semula: 0,
	sisa_kurang_lebih: 150000,
	kota_tanda_terima: 'Banjarbaru',
	tanggal_tanda_terima: '',
	bendahara_pegawai_id: null,
	bendahara_nama: 'Bendahara',
	bendahara_nip: '',
	penerima_pegawai_id: null,
	penerima_nama: 'Penerima',
	penerima_label_identitas: 'NIP',
	penerima_nomor_identitas: '',
	penerima_pangkat_golongan: null,
	pa_label: 'Pengguna Anggaran',
	pa_nama: 'PA',
	pa_pangkat_golongan: null,
	pa_nip: '',
	status: 'draft',
	catatan_revisi: '',
	items: [],
	created_by: null,
	updated_by: null,
	created_at: '',
	updated_at: '',
	warnings: []
};

const kwitansi: Kwitansi = {
	id: 1,
	tahun_anggaran: 2026,
	kode_rekening: '5.1.02',
	kode_sub_kegiatan: '1.01',
	nama_sub_kegiatan: 'Koordinasi',
	no_bku: 'BKU-1',
	tanggal_bku: '2026-01-21',
	sudah_terima_dari: '',
	keperluan: '',
	jumlah_uang: 150000,
	ppn: 0,
	sisa: 150000,
	pph: 0,
	jumlah_dibayarkan: 150000,
	kota_kwitansi: 'Banjarbaru',
	tanggal_kwitansi: '2026-01-21',
	tanggal_lunas: '',
	bendahara_pegawai_id: null,
	bendahara_nama: '',
	bendahara_nip: '',
	penerima_pegawai_id: null,
	penerima_nama: '',
	penerima_label_identitas: 'NIP',
	penerima_nomor_identitas: '',
	penerima_pangkat_golongan: null,
	pa_label: '',
	pa_nama: '',
	pa_pangkat_golongan: null,
	pa_nip: '',
	pptk_pegawai_id: null,
	pptk_nama: '',
	pptk_nip: '',
	tampilkan_kotak_paraf_ppk: true,
	status: 'draft',
	alasan_batal: '',
	rincian_biaya_ids: [1],
	created_by: null,
	updated_by: null,
	created_at: '',
	updated_at: '',
	warnings: []
};

describe('perjalanan dinas services tahap 4', () => {
	beforeEach(() => vi.clearAllMocks());

	it('sppdService memakai endpoint rincian biaya dan aksi workflow', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce(rincian);
		await sppdService.getRincianBiaya(2);
		expect(apiClient.get).toHaveBeenCalledWith('/sppd/2/rincian-biaya');

		vi.mocked(apiClient.put).mockResolvedValueOnce(rincian);
		await sppdService.saveRincianBiaya(2, {
			tanggal_lampiran: '2026-01-20',
			uang_dibayar_semula: 0,
			kota_tanda_terima: '',
			tanggal_tanda_terima: '',
			bendahara_nama: '',
			bendahara_nip: '',
			penerima_nama: '',
			penerima_label_identitas: 'NIP',
			penerima_nomor_identitas: '',
			penerima_pangkat_golongan: null,
			pa_label: '',
			pa_nama: '',
			pa_pangkat_golongan: null,
			pa_nip: '',
			items: []
		});
		expect(apiClient.put).toHaveBeenCalledWith('/sppd/2/rincian-biaya', expect.any(Object));

		vi.mocked(apiClient.post).mockResolvedValueOnce(rincian);
		await sppdService.ajukanRincianBiaya(2);
		expect(apiClient.post).toHaveBeenCalledWith('/sppd/2/rincian-biaya/ajukan');

		vi.mocked(apiClient.post).mockResolvedValueOnce(rincian);
		await sppdService.setujuiRincianBiaya(2);
		expect(apiClient.post).toHaveBeenCalledWith('/sppd/2/rincian-biaya/setujui');

		vi.mocked(apiClient.post).mockResolvedValueOnce(rincian);
		await sppdService.revisiRincianBiaya(2, 'Perbaikan');
		expect(apiClient.post).toHaveBeenCalledWith('/sppd/2/rincian-biaya/revisi', {
			catatan_revisi: 'Perbaikan'
		});

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['pdf']),
			filename: 'rincian.pdf'
		});
		await sppdService.dokumenRincianBiaya(2, 'pdf');
		expect(apiClient.download).toHaveBeenCalledWith('/sppd/2/rincian-biaya/dokumen?format=pdf');

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['pdf']),
			filename: 'dpr_2.pdf'
		});
		await sppdService.dokumenDPR(2, 'pdf');
		expect(apiClient.download).toHaveBeenCalledWith('/sppd/2/rincian-biaya/dpr?format=pdf');
	});

	it('sppdService mengelola bukti riil dan form upload', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce([]);
		await sppdService.listBukti(2);
		expect(apiClient.get).toHaveBeenCalledWith('/sppd/2/bukti');

		vi.mocked(apiClient.upload).mockResolvedValueOnce({ id: 9 });
		const file = new File(['isi'], 'bukti.pdf', { type: 'application/pdf' });
		await sppdService.uploadBukti([2], file, {
			keterangan_bukti: 'Tiket',
			tanggal_bukti: '2026-01-21',
			nominal_bukti: 50000,
			nomor_referensi: 'REF-1'
		});
		const [url, form] = vi.mocked(apiClient.upload).mock.calls[0];
		expect(url).toBe('/bukti-perjalanan');
		expect((form as FormData).get('keterangan_bukti')).toBe('Tiket');
		expect((form as FormData).get('nominal_bukti')).toBe('50000');
		expect((form as FormData).getAll('sppd_ids[]')).toEqual(['2']);

		vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 9 });
		await sppdService.tautkanBukti(9, [2, 3], 5);
		expect(apiClient.post).toHaveBeenCalledWith('/bukti-perjalanan/9/tautkan', {
			sppd_ids: [2, 3],
			rincian_biaya_item_id: 5
		});

		vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined);
		await sppdService.deleteBukti(9);
		expect(apiClient.delete).toHaveBeenCalledWith('/bukti-perjalanan/9');
	});

	it('kwitansiService memakai endpoint list, workflow, dan dokumen', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			data: [kwitansi],
			pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
		});
		await kwitansiService.list({ tahun: 2026, status: 'draft', q: 'BKU', page: 1, limit: 10 });
		expect(apiClient.get).toHaveBeenCalledWith(
			'/kwitansi?tahun=2026&status=draft&q=BKU&page=1&limit=10',
			{ customFetch: undefined }
		);

		vi.mocked(apiClient.post).mockResolvedValueOnce(kwitansi);
		await kwitansiService.verifikasiPPK(1);
		expect(apiClient.post).toHaveBeenCalledWith('/kwitansi/1/verifikasi-ppk');

		vi.mocked(apiClient.post).mockResolvedValueOnce(kwitansi);
		await kwitansiService.setujuiPA(1);
		expect(apiClient.post).toHaveBeenCalledWith('/kwitansi/1/setujui-pa');

		vi.mocked(apiClient.post).mockResolvedValueOnce(kwitansi);
		await kwitansiService.lunaskan(1, 'BKU-1', '2026-01-21', '2026-01-22');
		expect(apiClient.post).toHaveBeenCalledWith('/kwitansi/1/lunaskan', {
			no_bku: 'BKU-1',
			tanggal_bku: '2026-01-21',
			tanggal_lunas: '2026-01-22'
		});

		vi.mocked(apiClient.post).mockResolvedValueOnce(kwitansi);
		await kwitansiService.batal(1, 'Salah');
		expect(apiClient.post).toHaveBeenCalledWith('/kwitansi/1/batal', {
			alasan_batal: 'Salah'
		});

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['docx']),
			filename: 'kwitansi.docx'
		});
		await kwitansiService.dokumen(1, 'docx');
		expect(apiClient.download).toHaveBeenCalledWith('/kwitansi/1/dokumen?format=docx');
	});

	it('suratTugasService mengelola laporan PD dan foto', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({ id: 1 });
		await suratTugasService.getLaporan(3);
		expect(apiClient.get).toHaveBeenCalledWith('/surat-tugas/3/laporan', {
			customFetch: undefined
		});

		vi.mocked(apiClient.put).mockResolvedValueOnce({ id: 1 });
		await suratTugasService.saveLaporan(3, { hasil_laporan: 'Selesai' });
		expect(apiClient.put).toHaveBeenCalledWith('/surat-tugas/3/laporan', {
			hasil_laporan: 'Selesai'
		});

		vi.mocked(apiClient.upload).mockResolvedValueOnce({ id: 1 });
		const foto = new File(['x'], 'foto.png', { type: 'image/png' });
		await suratTugasService.uploadLaporanFoto(3, foto, 'Dokumentasi', 2);
		const [url, form] = vi.mocked(apiClient.upload).mock.calls[0];
		expect(url).toBe('/surat-tugas/3/laporan/foto');
		expect((form as FormData).get('keterangan_foto')).toBe('Dokumentasi');
		expect((form as FormData).get('urutan')).toBe('2');

		vi.mocked(apiClient.delete).mockResolvedValueOnce({ id: 1 });
		await suratTugasService.deleteLaporanFoto(3, 7);
		expect(apiClient.delete).toHaveBeenCalledWith('/surat-tugas/3/laporan/foto/7');

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['pdf']),
			filename: 'laporan.pdf'
		});
		await suratTugasService.dokumenLaporan(3, 'pdf');
		expect(apiClient.download).toHaveBeenCalledWith('/surat-tugas/3/laporan/dokumen?format=pdf');
	});
});
