import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import SuratTugasForm from './SuratTugasForm.svelte';
import { instansiService } from '$lib/services/instansiService';
import { pegawaiService } from '$lib/services/pegawaiService';
import { suratTugasService } from '$lib/services/suratTugasService';
import type { Instansi } from '$lib/types/instansi';
import type { Pegawai } from '$lib/types/pegawai';
import type { SuratTugas } from '$lib/types/suratTugas';
import { formatLocalDate } from '$lib/utils/tanggal';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$lib/services/instansiService', () => ({
	instansiService: { get: vi.fn() }
}));
vi.mock('$lib/services/pegawaiService', () => ({
	pegawaiService: { getAll: vi.fn() }
}));
vi.mock('$lib/services/suratTugasService', () => ({
	suratTugasService: {
		nextNomor: vi.fn(),
		defaults: vi.fn(),
		create: vi.fn(),
		update: vi.fn()
	}
}));

const instansi: Instansi = {
	id: 1,
	pemprov: 'PEMERINTAH KABUPATEN CONTOH',
	dinas: 'DINAS PENDIDIKAN CONTOH',
	alamat: 'Jalan Contoh 1',
	telepon: '0000',
	website: '',
	email: '',
	kota: 'Contoh',
	kode_klasifikasi_surat: '800',
	kode_instansi_surat: 'DISPENDIK',
	pejabat_atas_jabatan: '',
	pejabat_atas_nama: '',
	pejabat_atas_nip: '',
	formulir_kepada: '',
	formulir_cq: '',
	formulir_kota_tujuan: '',
	kode_klasifikasi_spt: '000.1.2.3',
	spt_nomor_awal: 1000,
	spt_ditetapkan_di: 'Contoh Kota',
	spt_penandatangan_label: 'KEPALA DINAS',
	spt_penandatangan_nama: 'Drs. Pejabat Contoh',
	spt_penandatangan_pangkat: 'Pembina Utama',
	spt_penandatangan_nip: '197001011990031001',
	has_logo: false,
	is_default_logo: false,
	updated_at: '2026-10-01T00:00:00Z'
};

const pegawai = [
	{
		id: 1,
		nip: '199001012020011001',
		nama: 'Pegawai Satu',
		gelar_depan: '',
		gelar_belakang: 'S.Kom',
		nama_panggilan: 'Satu',
		status_pegawai_id: 1,
		status_pegawai: 'PNS',
		pendidikan_akhir: '',
		avatar_url: '',
		tgl_berhenti: null,
		created_at: '',
		updated_at: ''
	},
	{
		id: 2,
		nip: '199202022021011002',
		nama: 'Pegawai Dua',
		gelar_depan: '',
		gelar_belakang: 'S.E',
		nama_panggilan: 'Dua',
		status_pegawai_id: 1,
		status_pegawai: 'PNS',
		pendidikan_akhir: '',
		avatar_url: '',
		tgl_berhenti: null,
		created_at: '',
		updated_at: ''
	}
] satisfies Pegawai[];

const defaults = {
	ditetapkan_di: 'Contoh Kota',
	penandatangan_label: 'KEPALA DINAS',
	penandatangan_nama: 'Drs. Pejabat Contoh',
	penandatangan_pangkat: 'Pembina Utama',
	penandatangan_nip: '197001011990031001',
	paraf_hierarki: ['Kepala Bidang', 'Kepala Seksi']
};

const existing: SuratTugas = {
	id: 5,
	tahun_surat: 2026,
	nomor_urut: 1100,
	nomor_surat: '000.1.2.3/1100/DISPENDIK/2026',
	tanggal_surat: '2026-10-02',
	perihal: 'Rapat Lama',
	dasar: ['Dasar Lama'],
	untuk: 'Mengikuti rapat lama',
	tujuan_daerah: 'Surabaya',
	tempat_tujuan: 'Aula Dinas',
	tanggal_mulai: '2026-10-08',
	tanggal_selesai: '2026-10-10',
	pengaju_nama: 'Kepala Bidang',
	ditetapkan_di: 'Contoh Kota',
	penandatangan_label: 'KEPALA DINAS',
	penandatangan_nama: 'Drs. Pejabat Contoh',
	penandatangan_pangkat: 'Pembina Utama',
	penandatangan_nip: '197001011990031001',
	paraf_hierarki: ['Kepala Bidang', 'Kepala Seksi'],
	peserta: [
		{
			id: 1,
			pegawai_id: 1,
			nama: 'Pegawai Satu S.Kom',
			nip: '199001012020011001',
			jabatan: 'Analis',
			pangkat_golongan: null,
			urutan: 1
		}
	],
	created_at: '2026-10-02 09:00:00',
	updated_at: '2026-10-02 09:00:00'
};

async function fillRequiredFields() {
	await fireEvent.input(screen.getByLabelText(/Perihal \/ Nama Kegiatan/i), {
		target: { value: 'Koordinasi Sertifikasi' }
	});
	await fireEvent.input(screen.getByLabelText(/Uraian Untuk/i), {
		target: { value: 'Dalam Rangka Koordinasi' }
	});
	await fireEvent.input(screen.getByLabelText(/Tujuan Daerah \/ Kota/i), {
		target: { value: 'Surabaya' }
	});
	await fireEvent.input(screen.getByLabelText(/Tempat \/ Alamat Tujuan Lengkap/i), {
		target: { value: 'Dinas Pariwisata Jawa Timur' }
	});
}

function setDate(label: RegExp, value: string) {
	return fireEvent.input(screen.getByLabelText(label), { target: { value } });
}

describe('SuratTugasForm', () => {
	beforeAll(() => {
		Element.prototype.animate = vi.fn().mockReturnValue({
			onfinish: vi.fn(),
			cancel: vi.fn(),
			play: vi.fn()
		});
	});

	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(instansiService.get).mockResolvedValue(instansi);
		vi.mocked(pegawaiService.getAll).mockResolvedValue({
			data: pegawai,
			pagination: { page: 1, limit: 20, total: 2, total_pages: 1 }
		});
		vi.mocked(suratTugasService.nextNomor).mockResolvedValue({
			tahun: 2026,
			nomor_urut: 1100,
			nomor_surat: '000.1.2.3/1100/DISPENDIK/2026'
		});
		vi.mocked(suratTugasService.defaults).mockResolvedValue(defaults);
		vi.mocked(suratTugasService.create).mockResolvedValue({ ...existing, id: 9 });
		vi.mocked(suratTugasService.update).mockResolvedValue(existing);
	});

	afterEach(() => {
		cleanup();
	});

	it('menampilkan pratinjau paragraf Untuk dan nomor otomatis dari pengaturan', async () => {
		render(SuratTugasForm, { props: { mode: 'tambah', onSaved: vi.fn() } });
		await waitFor(() => expect(instansiService.get).toHaveBeenCalled());
		await waitFor(() => expect(suratTugasService.nextNomor).toHaveBeenCalled());
		expect(screen.getByLabelText(/Tahun Surat/i)).toHaveValue(new Date().getFullYear());

		await fireEvent.input(screen.getByLabelText(/Tahun Surat/i), {
			target: { value: '2027' }
		});
		await waitFor(() =>
			expect(suratTugasService.nextNomor).toHaveBeenLastCalledWith(expect.any(String), 2027)
		);

		const nomorUrut = screen.getByLabelText(/Nomor Urut SPT/i) as HTMLInputElement;
		await waitFor(() => expect(nomorUrut.value).toBe('1100'));
		expect(screen.getByLabelText(/Nomor Surat Lengkap/i)).toHaveValue(
			'000.1.2.3/1100/DISPENDIK/2026'
		);

		await setDate(/Tanggal Mulai/i, '2026-10-08');
		await setDate(/Tanggal Selesai/i, '2026-10-10');
		await fireEvent.input(screen.getByLabelText(/Uraian Untuk/i), {
			target: { value: 'Dalam Rangka Koordinasi' }
		});
		await fireEvent.input(screen.getByLabelText(/Tempat \/ Alamat Tujuan Lengkap/i), {
			target: { value: 'Dinas Pariwisata Jawa Timur, Kota Surabaya' }
		});

		expect(screen.getByTestId('spt-untuk-preview')).toHaveTextContent(
			'Dalam Rangka Koordinasi pada Tanggal 8 s.d. 10 Oktober 2026 di Dinas Pariwisata Jawa Timur, Kota Surabaya.'
		);
	});

	it('menambah peserta, mengubah urutan, dan mengirim payload dengan paraf otomatis', async () => {
		const onSaved = vi.fn();
		render(SuratTugasForm, { props: { mode: 'tambah', onSaved } });
		await fillRequiredFields();
		const today = formatLocalDate(new Date());
		await setDate(/Tanggal Mulai/i, '2026-10-08');
		await setDate(/Tanggal Selesai/i, '2026-10-10');
		await setDate(/^Tanggal Surat/i, today);

		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Pegawai Satu/ })).toBeInTheDocument()
		);
		await fireEvent.click(screen.getByRole('button', { name: /Pegawai Satu/ }));
		await waitFor(() => expect(screen.getByText('1. Pegawai Satu S.Kom')).toBeInTheDocument());
		await fireEvent.click(screen.getByRole('button', { name: /Pegawai Dua/ }));
		await waitFor(() => expect(screen.getByText('2. Pegawai Dua S.E')).toBeInTheDocument());

		await fireEvent.click(screen.getByRole('button', { name: 'Naikkan Pegawai Dua S.E' }));
		expect(screen.getByText('1. Pegawai Dua S.E')).toBeInTheDocument();
		expect(screen.getByText('2. Pegawai Satu S.Kom')).toBeInTheDocument();

		await waitFor(() =>
			expect(screen.getByText(/Default: Kepala Bidang → Kepala Seksi/)).toBeInTheDocument()
		);
		expect(screen.getByLabelText(/Nama Penandatangan/i)).toHaveValue('Drs. Pejabat Contoh');

		await fireEvent.click(screen.getByRole('button', { name: 'Simpan SPT' }));
		await waitFor(() => expect(suratTugasService.create).toHaveBeenCalledTimes(1));
		const payload = vi.mocked(suratTugasService.create).mock.calls[0][0];
		expect(payload).toMatchObject({
			tanggal_surat: today,
			tahun_surat: new Date().getFullYear(),
			auto_nomor: true,
			nomor_urut: null,
			nomor_surat: null,
			perihal: 'Koordinasi Sertifikasi',
			untuk: 'Dalam Rangka Koordinasi',
			tujuan_daerah: 'Surabaya',
			tempat_tujuan: 'Dinas Pariwisata Jawa Timur',
			tanggal_mulai: '2026-10-08',
			tanggal_selesai: '2026-10-10',
			ditetapkan_di: 'Contoh Kota',
			penandatangan_label: 'KEPALA DINAS',
			penandatangan_nama: 'Drs. Pejabat Contoh',
			paraf_hierarki: null,
			peserta: [{ pegawai_id: 2 }, { pegawai_id: 1 }]
		});
		await waitFor(() => expect(onSaved).toHaveBeenCalled());
	});

	it('mode edit memuat snapshot, override paraf manual, dan mengirim update', async () => {
		const onSaved = vi.fn();
		render(SuratTugasForm, { props: { mode: 'edit', initial: existing, onSaved } });

		expect(screen.getByLabelText(/Perihal \/ Nama Kegiatan/i)).toHaveValue('Rapat Lama');
		expect(screen.getByLabelText(/Nomor Surat Lengkap/i)).toHaveValue(
			'000.1.2.3/1100/DISPENDIK/2026'
		);
		expect(screen.getByLabelText('Paraf hierarki 1')).toHaveValue('Kepala Bidang');
		expect(screen.getByLabelText('Paraf hierarki 2')).toHaveValue('Kepala Seksi');
		expect(screen.getByText('1. Pegawai Satu S.Kom')).toBeInTheDocument();
		expect(suratTugasService.nextNomor).not.toHaveBeenCalled();

		await fireEvent.input(screen.getByLabelText('Paraf hierarki 2'), {
			target: { value: 'Kepala Seksi Revisi' }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan SPT' }));
		await waitFor(() => expect(suratTugasService.update).toHaveBeenCalledTimes(1));
		const [id, payload] = vi.mocked(suratTugasService.update).mock.calls[0];
		expect(id).toBe(5);
		expect(payload).toMatchObject({
			auto_nomor: false,
			nomor_urut: 1100,
			nomor_surat: '000.1.2.3/1100/DISPENDIK/2026',
			perihal: 'Rapat Lama',
			paraf_hierarki: ['Kepala Bidang', 'Kepala Seksi Revisi'],
			peserta: [{ pegawai_id: 1 }]
		});
		await waitFor(() => expect(onSaved).toHaveBeenCalled());
	});

	it('menolak tanggal selesai lebih awal dari tanggal mulai di sisi klien', async () => {
		render(SuratTugasForm, { props: { mode: 'tambah', onSaved: vi.fn() } });
		await fillRequiredFields();
		await setDate(/Tanggal Mulai/i, '2026-10-10');
		await setDate(/Tanggal Selesai/i, '2026-10-08');
		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Pegawai Satu/ })).toBeInTheDocument()
		);
		await fireEvent.click(screen.getByRole('button', { name: /Pegawai Satu/ }));
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan SPT' }));
		expect(await screen.findByRole('alert')).toHaveTextContent(
			'tidak boleh lebih awal dari tanggal mulai'
		);
		expect(suratTugasService.create).not.toHaveBeenCalled();
	});
});
