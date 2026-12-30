import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import DynamicCutiForm from './DynamicCutiForm.svelte';
import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
import type { CutiFormSchema } from '$lib/types/cuti_form';

vi.mock('$lib/services/pengajuanCutiService', () => ({
	pengajuanCutiService: {
		getFormSchema: vi.fn(),
		previewDurasi: vi.fn()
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
		},
		{
			key: 'tanggal_surat_dokter',
			label: 'Tanggal Surat Keterangan Dokter',
			type: 'date',
			required: true
		}
	],
	attachments: [
		{
			kategori: 'surat_keterangan',
			label: 'Surat Keterangan Dokter',
			required: true,
			accept: ['pdf', 'jpg'],
			max_size_mb: 5
		}
	]
};

describe('DynamicCutiForm', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(pengajuanCutiService.previewDurasi).mockResolvedValue({
			jumlah_hari_kerja: 14,
			durasi_nilai: 14,
			satuan_durasi: 'hari_kalender',
			label: '14 (EMPAT BELAS) HARI KALENDER',
			valid: true
		});
	});

	afterEach(() => cleanup());

	it('memuat schema dan menampilkan field khusus jenis cuti', async () => {
		vi.mocked(pengajuanCutiService.getFormSchema).mockResolvedValueOnce(schema);

		render(DynamicCutiForm, {
			props: {
				jenisCutiId: 3,
				jenisCutiNama: 'Cuti Sakit',
				tanggalMulai: '2027-02-01',
				tanggalSelesai: '2027-02-14'
			}
		});

		await waitFor(() => {
			expect(screen.getByLabelText(/Nomor Surat Keterangan Dokter/)).toBeTruthy();
		});
		expect(screen.getByLabelText(/Tanggal Surat Keterangan Dokter/)).toBeTruthy();
		expect(screen.getByText('Data Khusus Cuti Sakit')).toBeTruthy();
		expect(screen.getByText('Surat Keterangan Dokter')).toBeTruthy();
		expect(pengajuanCutiService.getFormSchema).toHaveBeenCalledWith(3);
	});

	it('menolak file dengan format tidak diizinkan dan menerima PDF', async () => {
		vi.mocked(pengajuanCutiService.getFormSchema).mockResolvedValueOnce(schema);
		render(DynamicCutiForm, {
			props: { jenisCutiId: 3, tanggalMulai: '', tanggalSelesai: '' }
		});
		await waitFor(() => expect(document.getElementById('lampiran_surat_keterangan')).toBeTruthy());
		const input = document.getElementById('lampiran_surat_keterangan') as HTMLInputElement;

		const invalid = new File(['isi'], 'dokumen.txt', { type: 'text/plain' });
		await fireEvent.change(input, { target: { files: [invalid] } });
		await waitFor(() => expect(screen.getByText(/format harus PDF/)).toBeTruthy());

		const valid = new File(['%PDF-1.4'], 'surat.pdf', { type: 'application/pdf' });
		await fireEvent.change(input, { target: { files: [valid] } });
		await waitFor(() => expect(screen.getByText(/surat\.pdf/)).toBeTruthy());
	});

	it('tidak merender field khusus untuk jenis cuti tanpa field', async () => {
		vi.mocked(pengajuanCutiService.getFormSchema).mockResolvedValueOnce({
			...schema,
			jenis_cuti_id: 1,
			kode: 'TAHUNAN',
			nama: 'Cuti Tahunan',
			satuan_durasi: 'hari_kerja',
			fields: [],
			attachments: []
		});
		render(DynamicCutiForm, { props: { jenisCutiId: 1 } });
		await waitFor(() => expect(pengajuanCutiService.getFormSchema).toHaveBeenCalledWith(1));
		expect(screen.queryByText(/Data Khusus/)).not.toBeInTheDocument();
	});
});
