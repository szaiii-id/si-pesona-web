import { describe, it, expect, vi, beforeEach } from 'vitest';
import { pengajuanCutiService } from './pengajuanCutiService';
import { lampiranCutiService } from './lampiranCutiService';
import { apiClient } from '../api/client';
import type { CutiFormSchema, LampiranCuti } from '../types/cuti_form';

vi.mock('../api/client', () => ({
	apiClient: {
		get: vi.fn(),
		post: vi.fn(),
		put: vi.fn(),
		patch: vi.fn(),
		delete: vi.fn(),
		upload: vi.fn(),
		uploadPut: vi.fn(),
		download: vi.fn()
	}
}));

const schema: CutiFormSchema = {
	jenis_cuti_id: 3,
	kode: 'SAKIT',
	nama: 'Cuti Sakit',
	schema_version: 1,
	satuan_durasi: 'hari_kalender',
	fields: [
		{
			key: 'nomor_surat_dokter',
			label: 'Nomor Surat Keterangan Dokter',
			type: 'text',
			required: true
		}
	],
	attachments: [
		{
			kategori: 'surat_keterangan',
			label: 'Surat Keterangan Dokter',
			required: true,
			accept: ['pdf'],
			max_size_mb: 5
		}
	]
};

const lampiran: LampiranCuti = {
	id: 9,
	pengajuan_cuti_id: 1,
	kategori: 'surat_keterangan',
	nama_asli: 'surat.pdf',
	mime_type: 'application/pdf',
	ukuran: 100,
	created_at: '2026-12-30 10:00:00'
};

describe('Cuti per jenis service', () => {
	beforeEach(() => vi.clearAllMocks());

	it('getFormSchema memanggil endpoint schema jenis cuti', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce(schema);
		const result = await pengajuanCutiService.getFormSchema(3);
		expect(apiClient.get).toHaveBeenCalledWith('/jenis-cuti/3/form-schema', {
			customFetch: undefined
		});
		expect(result.kode).toBe('SAKIT');
	});

	it('previewDurasi memanggil endpoint preview', async () => {
		const preview = {
			jumlah_hari_kerja: 14,
			durasi_nilai: 14,
			satuan_durasi: 'hari_kalender' as const,
			label: '14 (EMPAT BELAS) HARI KALENDER',
			valid: true
		};
		vi.mocked(apiClient.post).mockResolvedValueOnce(preview);
		const payload = {
			jenis_cuti_id: 3,
			tanggal_mulai: '2027-02-01',
			tanggal_selesai: '2027-02-14'
		};
		const result = await pengajuanCutiService.previewDurasi(payload);
		expect(apiClient.post).toHaveBeenCalledWith('/cuti/preview-durasi', payload);
		expect(result).toEqual(preview);
	});

	it('create dengan lampiran mengirim multipart data + file', async () => {
		vi.mocked(apiClient.upload).mockResolvedValueOnce({ id: 1 } as never);
		const file = new File(['%PDF-1.4'], 'surat.pdf', { type: 'application/pdf' });
		await pengajuanCutiService.create(
			{
				pegawai_id: 10,
				jenis_cuti_id: 3,
				alasan: 'Sakit',
				tanggal_mulai: '2027-02-01',
				tanggal_selesai: '2027-02-14',
				alamat_selama_cuti: 'Banjarbaru',
				telepon_selama_cuti: '0812',
				kode_klasifikasi_surat: '800.1.11.4',
				nomor_surat_keluar: '004',
				tahun_surat: 2026,
				tanggal_surat: '2026-12-30',
				tanggal_libur: [],
				data_tambahan: { nomor_surat_dokter: '445/123' }
			},
			[{ kategori: 'surat_keterangan', file }]
		);
		expect(apiClient.upload).toHaveBeenCalledTimes(1);
		const [endpoint, formData] = vi.mocked(apiClient.upload).mock.calls[0] as [string, FormData];
		expect(endpoint).toBe('/cuti');
		expect(JSON.parse(String(formData.get('data'))).data_tambahan.nomor_surat_dokter).toBe(
			'445/123'
		);
		expect(formData.get('lampiran_surat_keterangan')).toBeTruthy();
	});

	it('update dengan lampiran memakai uploadPut', async () => {
		vi.mocked(apiClient.uploadPut).mockResolvedValueOnce({ id: 1 } as never);
		const file = new File(['%PDF-1.4'], 'surat.pdf', { type: 'application/pdf' });
		await pengajuanCutiService.update(
			1,
			{
				jenis_cuti_id: 3,
				alasan: 'Sakit',
				tanggal_mulai: '2027-02-01',
				tanggal_selesai: '2027-02-14',
				alamat_selama_cuti: 'Banjarbaru',
				telepon_selama_cuti: '0812',
				kode_klasifikasi_surat: '800.1.11.4',
				nomor_surat_keluar: '004',
				tahun_surat: 2026,
				tanggal_surat: '2026-12-30',
				tanggal_libur: [],
				data_tambahan: {}
			},
			[{ kategori: 'bukti_pendukung', file }]
		);
		expect(apiClient.uploadPut).toHaveBeenCalledWith('/cuti/1', expect.any(FormData));
	});

	it('service lampiran: list, upload, download, delete', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce([lampiran]);
		expect(await lampiranCutiService.list(1)).toEqual([lampiran]);
		expect(apiClient.get).toHaveBeenCalledWith('/cuti/1/lampiran', { customFetch: undefined });

		vi.mocked(apiClient.upload).mockResolvedValueOnce(lampiran);
		const file = new File(['%PDF-1.4'], 'surat.pdf', { type: 'application/pdf' });
		await lampiranCutiService.upload(1, 'surat_keterangan', file);
		expect(apiClient.upload).toHaveBeenCalledWith('/cuti/1/lampiran', expect.any(FormData));

		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['x']),
			filename: 'surat.pdf'
		});
		await lampiranCutiService.download(1, 9);
		expect(apiClient.download).toHaveBeenCalledWith('/cuti/1/lampiran/9');

		vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined);
		await lampiranCutiService.delete(1, 9);
		expect(apiClient.delete).toHaveBeenCalledWith('/cuti/1/lampiran/9');
	});
});
