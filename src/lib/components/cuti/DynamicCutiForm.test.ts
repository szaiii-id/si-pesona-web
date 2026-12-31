import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import DynamicCutiForm from './DynamicCutiForm.svelte';
import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
import type { CutiFormSchema } from '$lib/types/cuti_form';
import { hariLiburService } from '$lib/services/hariLiburService';
import { setUser, clear } from '$lib/stores/authStore';
import { tanggalHariIni } from '$lib/utils/tanggal';

vi.mock('$lib/services/pengajuanCutiService', () => ({
	pengajuanCutiService: {
		getFormSchema: vi.fn(),
		previewDurasi: vi.fn()
	}
}));

vi.mock('$lib/services/hariLiburService', () => ({
	hariLiburService: {
		sync: vi.fn()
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

	afterEach(() => {
		cleanup();
		clear();
	});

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

	it('menampilkan peringatan tahun tanpa libur untuk pegawai tanpa tombol sync', async () => {
		setUser({
			id: 1,
			pegawai_id: 1,
			nip: '199001012020011001',
			nama: 'Pegawai',
			role: 'pegawai',
			is_active: true,
			must_change_password: false
		});
		vi.mocked(pengajuanCutiService.getFormSchema).mockResolvedValueOnce({
			...schema,
			jenis_cuti_id: 1,
			kode: 'TAHUNAN',
			nama: 'Cuti Tahunan',
			satuan_durasi: 'hari_kerja',
			fields: [],
			attachments: []
		});
		vi.mocked(pengajuanCutiService.previewDurasi).mockResolvedValue({
			jumlah_hari_kerja: 2,
			durasi_nilai: 2,
			satuan_durasi: 'hari_kerja',
			label: '2 (DUA) HARI KERJA',
			valid: true,
			libur_belum_tersedia: true,
			tahun_tanpa_libur: [2027]
		});

		render(DynamicCutiForm, {
			props: {
				jenisCutiId: 1,
				tanggalMulai: '2027-02-01',
				tanggalSelesai: '2027-02-03'
			}
		});

		await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
		expect(screen.getByText(/tahun 2027/)).toBeTruthy();
		expect(screen.getByText(/hubungi admin atau operator/)).toBeTruthy();
		expect(screen.queryByRole('button', { name: /Sync Hari Libur/ })).not.toBeInTheDocument();
	});

	it('menampilkan tombol sync dan tautan kelola untuk operator', async () => {
		setUser({
			id: 2,
			pegawai_id: 2,
			nip: '198001012020011001',
			nama: 'Operator',
			role: 'operator',
			is_active: true,
			must_change_password: false
		});
		vi.mocked(pengajuanCutiService.getFormSchema).mockResolvedValueOnce({
			...schema,
			jenis_cuti_id: 1,
			kode: 'TAHUNAN',
			nama: 'Cuti Tahunan',
			satuan_durasi: 'hari_kerja',
			fields: [],
			attachments: []
		});
		vi.mocked(pengajuanCutiService.previewDurasi).mockResolvedValue({
			jumlah_hari_kerja: 2,
			durasi_nilai: 2,
			satuan_durasi: 'hari_kerja',
			label: '2 (DUA) HARI KERJA',
			valid: true,
			libur_belum_tersedia: true,
			tahun_tanpa_libur: [2027]
		});
		vi.mocked(hariLiburService.sync).mockResolvedValue({
			id: 1,
			status: 'success',
			sumber_url: 'https://example.com/feed',
			tahun_target: [2027],
			jumlah_baru: 1,
			jumlah_diperbarui: 0,
			jumlah_dinonaktifkan: 0,
			jumlah_dilewati_manual: 0,
			pesan_error: '',
			started_at: '',
			finished_at: ''
		});

		const onHolidaysSynced = vi.fn();
		render(DynamicCutiForm, {
			props: {
				jenisCutiId: 1,
				tanggalMulai: '2027-02-01',
				tanggalSelesai: '2027-02-03',
				onHolidaysSynced
			}
		});

		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Sync Hari Libur/ })).toBeTruthy()
		);
		const link = screen.getByRole('link', { name: /Kelola Hari Libur/ });
		expect(link).toHaveAttribute('href', '/master-hari-libur');
		await fireEvent.click(screen.getByRole('button', { name: /Sync Hari Libur/ }));
		await waitFor(() => expect(hariLiburService.sync).toHaveBeenCalledWith([2027]));
		expect(onHolidaysSynced).toHaveBeenCalledTimes(1);
	});

	it('memicu preview durasi untuk default hari ini 1 hari', async () => {
		vi.mocked(pengajuanCutiService.getFormSchema).mockResolvedValueOnce({
			...schema,
			jenis_cuti_id: 1,
			kode: 'TAHUNAN',
			nama: 'Cuti Tahunan',
			satuan_durasi: 'hari_kerja',
			fields: [],
			attachments: []
		});
		const today = tanggalHariIni();
		vi.mocked(pengajuanCutiService.previewDurasi).mockResolvedValue({
			jumlah_hari_kerja: 1,
			durasi_nilai: 1,
			satuan_durasi: 'hari_kerja',
			label: '1 (SATU) HARI KERJA',
			valid: true,
			libur_belum_tersedia: false,
			tahun_tanpa_libur: []
		});

		render(DynamicCutiForm, {
			props: {
				jenisCutiId: 1,
				tanggalMulai: today,
				tanggalSelesai: today
			}
		});

		await waitFor(
			() => {
				expect(pengajuanCutiService.previewDurasi).toHaveBeenCalledWith({
					jenis_cuti_id: 1,
					tanggal_mulai: today,
					tanggal_selesai: today
				});
			},
			{ timeout: 2000 }
		);
	});
});
