import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import SuratTugasForm from './SuratTugasForm.svelte';
import { instansiService } from '$lib/services/instansiService';
import { pegawaiService } from '$lib/services/pegawaiService';
import { suratTugasService } from '$lib/services/suratTugasService';
import { kodeKlasifikasiService } from '$lib/services/kodeKlasifikasiService';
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
vi.mock('$lib/services/kodeKlasifikasiService', () => ({
	kodeKlasifikasiService: {
		getByKode: vi.fn(),
		list: vi.fn()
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
	pejabat_atas_pangkat: '',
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
		id: 11,
		nip: '197508222010011005',
		nama: 'AHMADIN',
		gelar_depan: '',
		gelar_belakang: 'SE',
		nama_panggilan: 'Ahmadin',
		satuan_kerja_alias: 'PKA',
		satuan_kerja_nama: 'Sub Bagian Perencanaan, Keuangan, dan Aset',
		status_pegawai_id: 1,
		status_pegawai: 'Aktif',
		pendidikan_akhir: '',
		avatar_url: '',
		tgl_berhenti: null,
		created_at: '',
		updated_at: ''
	},
	{
		id: 12,
		nip: '197003251994032004',
		nama: 'ST MILIAN SARI',
		gelar_depan: '',
		gelar_belakang: 'S.AP',
		nama_panggilan: 'Milian',
		satuan_kerja_alias: 'UMPEG',
		satuan_kerja_nama: 'Sub Bagian Umum dan Kepegawaian',
		status_pegawai_id: 1,
		status_pegawai: 'Aktif',
		pendidikan_akhir: '',
		avatar_url: '',
		tgl_berhenti: null,
		created_at: '',
		updated_at: ''
	},
	{
		id: 13,
		nip: '198911282025212111',
		nama: 'KIKI WULANDARI',
		gelar_depan: '',
		gelar_belakang: 'S.Kom',
		nama_panggilan: 'Kiki',
		satuan_kerja_alias: 'UMPEG',
		satuan_kerja_nama: 'Sub Bagian Umum dan Kepegawaian',
		status_pegawai_id: 1,
		status_pegawai: 'Aktif',
		pendidikan_akhir: '',
		avatar_url: '',
		tgl_berhenti: null,
		created_at: '',
		updated_at: ''
	}
] satisfies Pegawai[];

const existing: SuratTugas = {
	id: 5,
	tahun_surat: 2026,
	kode_klasifikasi_spt: '000.1.2.3',
	nomor_urut: 1100,
	nomor_surat: '000.1.2.3/1100/DISPENDIK/2026',
	tanggal_surat: '2026-10-02',
	perihal: 'Rapat Lama',
	dasar: ['Dasar Lama'],
	untuk: 'Mengikuti rapat lama',
	untuk_items: ['Mengikuti rapat lama'],
	tujuan_daerah: 'Surabaya',
	tempat_tujuan: 'Aula Dinas',
	tanggal_mulai: '2026-10-08',
	tanggal_selesai: '2026-10-10',
	pengaju_pegawai_id: 11,
	pengaju_nama: 'AHMADIN SE',
	pengaju_nip: '197508222010011005',
	ditetapkan_di: 'Contoh Kota',
	penandatangan_label: 'KEPALA DINAS',
	penandatangan_nama: 'Drs. Pejabat Contoh',
	penandatangan_pangkat: 'Pembina Utama',
	penandatangan_nip: '197001011990031001',
	paraf_hierarki: ['Kepala Bidang', 'Kepala Seksi'],
	peserta: [
		{
			id: 1,
			pegawai_id: 11,
			nama: 'AHMADIN SE',
			nama_panggilan: 'Ahmadin',
			satuan_kerja_alias: 'PKA',
			satuan_kerja_nama: 'Sub Bagian Perencanaan, Keuangan, dan Aset',
			nip: '197508222010011005',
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
	const audit = screen.queryByLabelText(/Catatan Internal/i);
	if (audit) await fireEvent.input(audit, { target: { value: 'Catatan uji backdate' } });
}

async function fillAuditIfPresent() {
	const el = screen.queryByLabelText(/Catatan Internal/i);
	if (el) await fireEvent.input(el, { target: { value: 'Catatan uji backdate/susulan' } });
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
			pagination: { page: 1, limit: 20, total: 3, total_pages: 1 }
		});
		vi.mocked(suratTugasService.create).mockResolvedValue({ ...existing, id: 9 });
		vi.mocked(suratTugasService.update).mockResolvedValue(existing);
		vi.mocked(kodeKlasifikasiService.getByKode).mockImplementation(async (kode) => ({
			id: 1,
			kode,
			parent_kode: '',
			uraian: `Uraian ${kode}`,
			level: 3,
			rumpun: kode.split('.')[0],
			fungsi: 'substantif',
			kata_kunci: '',
			is_selectable: true,
			is_favorit: false,
			is_active: true,
			sumber_regulasi: 'Pergub Kalsel 057/2023',
			catatan: '',
			created_at: '',
			updated_at: ''
		}));
		vi.mocked(kodeKlasifikasiService.list).mockResolvedValue({
			data: [
				{
					id: 1,
					kode: '900.1',
					parent_kode: '900',
					uraian: 'Uraian 900.1',
					level: 3,
					rumpun: '900',
					fungsi: 'substantif',
					kata_kunci: '',
					is_selectable: true,
					is_favorit: false,
					is_active: true,
					sumber_regulasi: 'Pergub Kalsel 057/2023',
					catatan: '',
					created_at: '',
					updated_at: ''
				}
			],
			pagination: { page: 1, limit: 30, total: 1, total_pages: 1 }
		});
	});

	afterEach(() => {
		cleanup();
	});

	it('mengisi kode klasifikasi dari pengaturan, tanpa field nomor manual dan penandatangan', async () => {
		render(SuratTugasForm, { props: { mode: 'tambah', onSaved: vi.fn() } });
		await waitFor(() => expect(instansiService.get).toHaveBeenCalled());
		await waitFor(() =>
			expect(screen.getByLabelText(/Kode Klasifikasi SPT/i)).toHaveValue('000.1.2.3')
		);
		expect(screen.getByLabelText(/Tahun Surat/i)).toHaveValue(String(new Date().getFullYear()));
		expect(screen.queryByLabelText(/Nomor Urut SPT/i)).not.toBeInTheDocument();
		expect(screen.queryByLabelText(/Nomor Surat Lengkap/i)).not.toBeInTheDocument();
		expect(screen.queryByText(/Penandatangan & Paraf Hierarki/i)).not.toBeInTheDocument();
		expect(screen.queryByText(/Paraf Hierarki/i)).not.toBeInTheDocument();
		expect(suratTugasService.nextNomor).not.toHaveBeenCalled();
		expect(suratTugasService.defaults).not.toHaveBeenCalled();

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

	it('menambah peserta, mengubah urutan, memilih pengaju pegawai, dan mengirim payload', async () => {
		const onSaved = vi.fn();
		render(SuratTugasForm, { props: { mode: 'tambah', onSaved } });
		await fillRequiredFields();
		const today = formatLocalDate(new Date());
		await setDate(/Tanggal Mulai/i, '2026-10-08');
		await setDate(/Tanggal Selesai/i, '2026-10-10');
		await setDate(/^Tanggal Surat/i, today);

		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Ahmadin \(PKA\)/ })).toBeInTheDocument()
		);
		expect(screen.getByRole('button', { name: /Kiki \(UMPEG\)/ })).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: /Ahmadin \(PKA\)/ }));
		await waitFor(() => expect(screen.getByText('1. Ahmadin (PKA)')).toBeInTheDocument());
		await fireEvent.click(screen.getByRole('button', { name: /Milian \(UMPEG\)/ }));
		await waitFor(() => expect(screen.getByText('2. Milian (UMPEG)')).toBeInTheDocument());

		await fireEvent.click(screen.getByRole('button', { name: 'Naikkan Milian (UMPEG)' }));
		expect(screen.getByText('1. Milian (UMPEG)')).toBeInTheDocument();
		expect(screen.getByText('2. Ahmadin (PKA)')).toBeInTheDocument();

		// Pilih pengaju/penanggung jawab dari master pegawai.
		await fireEvent.input(screen.getByLabelText(/Pengaju \/ Penanggung Jawab/i), {
			target: { value: 'AHMADIN' }
		});
		await waitFor(() =>
			expect(screen.getByRole('button', { name: /AHMADIN.*Pilih/i })).toBeInTheDocument()
		);
		await fireEvent.click(screen.getByRole('button', { name: /AHMADIN.*Pilih/i }));
		expect(screen.getByTestId('pengaju-terpilih')).toHaveTextContent('AHMADIN SE');

		// Tambah poin Untuk kedua dan pastikan pratinjau menjadi daftar bernomor.
		await fireEvent.click(screen.getByRole('button', { name: /\+ Tambah Poin/i }));
		await fireEvent.input(screen.getByLabelText(/Poin Untuk 2/i), {
			target: { value: 'Konsultasi pelaksanaan' }
		});
		expect(screen.getByTestId('spt-untuk-preview').tagName).toBe('OL');
		expect(screen.getByTestId('spt-untuk-preview').querySelectorAll('li')).toHaveLength(2);

		await fillAuditIfPresent();
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Draft' }));
		await waitFor(() => expect(suratTugasService.create).toHaveBeenCalledTimes(1));
		const payload = vi.mocked(suratTugasService.create).mock.calls[0][0];
		expect(payload).toMatchObject({
			tanggal_surat: today,
			tahun_surat: new Date().getFullYear(),
			kode_klasifikasi_spt: '000.1.2.3',
			perihal: 'Koordinasi Sertifikasi',
			untuk: 'Dalam Rangka Koordinasi; Konsultasi pelaksanaan',
			untuk_items: ['Dalam Rangka Koordinasi', 'Konsultasi pelaksanaan'],
			tujuan_daerah: 'Surabaya',
			tempat_tujuan: 'Dinas Pariwisata Jawa Timur',
			tanggal_mulai: '2026-10-08',
			tanggal_selesai: '2026-10-10',
			pengaju_pegawai_id: 11,
			pengaju_nama: 'AHMADIN SE',
			peserta: [{ pegawai_id: 12 }, { pegawai_id: 11 }]
		});
		expect(payload).not.toHaveProperty('nomor_urut');
		expect(payload).not.toHaveProperty('nomor_surat');
		expect(payload).not.toHaveProperty('auto_nomor');
		expect(payload).not.toHaveProperty('penandatangan_nama');
		expect(payload).not.toHaveProperty('paraf_hierarki');
		expect(payload).not.toHaveProperty('ditetapkan_di');
		await waitFor(() => expect(onSaved).toHaveBeenCalled());
	});

	it('mode edit memuat kode klasifikasi dan pengaju pegawai lalu mengirim update', async () => {
		const onSaved = vi.fn();
		render(SuratTugasForm, { props: { mode: 'edit', initial: existing, onSaved } });

		expect(screen.getByLabelText(/Kode Klasifikasi SPT/i)).toHaveValue('000.1.2.3');
		expect(screen.getByLabelText(/Perihal \/ Nama Kegiatan/i)).toHaveValue('Rapat Lama');
		expect(screen.getByTestId('pengaju-terpilih')).toHaveTextContent('AHMADIN SE');
		expect(screen.getByText('1. Ahmadin (PKA)')).toBeInTheDocument();
		expect(screen.queryByLabelText(/Nomor Surat Lengkap/i)).not.toBeInTheDocument();
		expect(suratTugasService.nextNomor).not.toHaveBeenCalled();

		await fireEvent.click(screen.getByRole('button', { name: 'Pilih' }));
		await waitFor(() => expect(screen.getByTestId('klasifikasi-option-900.1')).toBeInTheDocument());
		await fireEvent.click(screen.getByTestId('klasifikasi-option-900.1'));
		const auditEdit = screen.queryByLabelText(/Catatan Internal/i);
		if (auditEdit) await fireEvent.input(auditEdit, { target: { value: 'Catatan uji edit' } });
		await fillAuditIfPresent();
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Draft' }));
		await waitFor(() => expect(suratTugasService.update).toHaveBeenCalledTimes(1));
		const [id, payload] = vi.mocked(suratTugasService.update).mock.calls[0];
		expect(id).toBe(5);
		expect(payload).toMatchObject({
			tahun_surat: 2026,
			kode_klasifikasi_spt: '900.1',
			perihal: 'Rapat Lama',
			pengaju_pegawai_id: 11,
			pengaju_nama: 'AHMADIN SE',
			peserta: [{ pegawai_id: 11 }]
		});
		expect(payload).not.toHaveProperty('nomor_surat');
		expect(payload).not.toHaveProperty('penandatangan_nama');
		await waitFor(() => expect(onSaved).toHaveBeenCalled());
	});

	it('mengirim tanpa_paraf_hierarki true saat opsi inisiatif pimpinan dicentang', async () => {
		const onSaved = vi.fn();
		render(SuratTugasForm, {
			props: { mode: 'edit', initial: { ...existing, tanpa_paraf_hierarki: false }, onSaved }
		});
		const checkbox = screen.getByLabelText(/Sembunyikan paraf jabatan/i);
		expect(checkbox).not.toBeChecked();
		await fireEvent.click(checkbox);
		expect(checkbox).toBeChecked();
		await fillAuditIfPresent();
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Draft' }));
		await waitFor(() => expect(suratTugasService.update).toHaveBeenCalledTimes(1));
		const [, payload] = vi.mocked(suratTugasService.update).mock.calls[0];
		expect(payload.tanpa_paraf_hierarki).toBe(true);
	});

	it('otomatis menandai tanpa paraf bila peserta utama adalah pejabat atas', async () => {
		vi.mocked(instansiService.get).mockResolvedValue({
			...instansi,
			pejabat_atas_nip: '197508222010011005'
		});
		const onSaved = vi.fn();
		render(SuratTugasForm, {
			props: { mode: 'edit', initial: { ...existing, tanpa_paraf_hierarki: false }, onSaved }
		});
		const checkbox = screen.getByLabelText(/Sembunyikan paraf jabatan/i);
		await waitFor(() => expect(checkbox).toBeChecked());
		expect(checkbox).toBeDisabled();
		await fillAuditIfPresent();
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Draft' }));
		await waitFor(() => expect(suratTugasService.update).toHaveBeenCalledTimes(1));
		const [, payload] = vi.mocked(suratTugasService.update).mock.calls[0];
		expect(payload.tanpa_paraf_hierarki).toBe(true);
	});

	it('paraf tetap tampil saat pimpinan membuat SPT untuk staf', async () => {
		vi.mocked(instansiService.get).mockResolvedValue({
			...instansi,
			pejabat_atas_nip: '197508222010011005'
		});
		const onSaved = vi.fn();
		const stafPeserta = {
			...existing.peserta[0],
			id: 2,
			pegawai_id: 12,
			nama: 'ST MILIAN SARI',
			nama_panggilan: 'Milian',
			nip: '197003251994032004'
		};
		render(SuratTugasForm, {
			props: {
				mode: 'edit',
				initial: {
					...existing,
					tanpa_paraf_hierarki: false,
					pengaju_pegawai_id: 11,
					pengaju_nama: 'AHMADIN SE',
					pengaju_nip: '197508222010011005',
					peserta: [stafPeserta]
				},
				onSaved
			}
		});
		const checkbox = screen.getByLabelText(/Sembunyikan paraf jabatan/i);
		await waitFor(() => expect(instansiService.get).toHaveBeenCalled());
		await waitFor(() => expect(checkbox).not.toBeChecked());
		expect(checkbox).toBeEnabled();
		await fillAuditIfPresent();
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Draft' }));
		await waitFor(() => expect(suratTugasService.update).toHaveBeenCalledTimes(1));
		const [, payload] = vi.mocked(suratTugasService.update).mock.calls[0];
		expect(payload.tanpa_paraf_hierarki).toBe(false);
	});

	it('menolak tanggal selesai lebih awal dari tanggal mulai di sisi klien', async () => {
		render(SuratTugasForm, { props: { mode: 'tambah', onSaved: vi.fn() } });
		await fillRequiredFields();
		await setDate(/Tanggal Mulai/i, '2026-10-10');
		await setDate(/Tanggal Selesai/i, '2026-10-08');
		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Ahmadin \(PKA\)/ })).toBeInTheDocument()
		);
		await fireEvent.click(screen.getByRole('button', { name: /Ahmadin \(PKA\)/ }));
		await fillAuditIfPresent();
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Draft' }));
		expect(await screen.findByRole('alert')).toHaveTextContent(
			'tidak boleh lebih awal dari tanggal mulai'
		);
		expect(suratTugasService.create).not.toHaveBeenCalled();
	});
});
