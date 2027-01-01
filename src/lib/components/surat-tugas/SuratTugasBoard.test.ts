import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SuratTugasBoard from './SuratTugasBoard.svelte';
import { suratTugasService } from '$lib/services/suratTugasService';
import { clear, setUser } from '$lib/stores/authStore';
import type { SuratTugas, SuratTugasListResponse } from '$lib/types/suratTugas';

vi.mock('$lib/services/suratTugasService', () => ({
	suratTugasService: {
		getAll: vi.fn(),
		exportExcel: vi.fn(),
		delete: vi.fn()
	}
}));

const item: SuratTugas = {
	id: 1,
	tahun_surat: 2026,
	kode_klasifikasi_spt: '000.1.2.3',
	nomor_urut: 1100,
	nomor_surat: '000.1.2.3/1100/DISPAR/2026',
	tanggal_surat: '2026-02-02',
	perihal: 'Rapat Koordinasi Bulanan',
	dasar: ['Dasar 1'],
	untuk: 'Mengikuti rapat koordinasi',
	untuk_items: ['Mengikuti rapat koordinasi'],
	tujuan_daerah: 'Surabaya',
	tempat_tujuan: 'Aula Dinas',
	tanggal_mulai: '2026-02-03',
	tanggal_selesai: '2026-02-04',
	pengaju_pegawai_id: 11,
	pengaju_nama: 'Kepala Bidang',
	pengaju_nip: '197508222010011005',
	ditetapkan_di: 'Banjarbaru',
	penandatangan_label: 'KEPALA DINAS',
	penandatangan_nama: 'Pejabat',
	penandatangan_pangkat: 'Pembina',
	penandatangan_nip: '197001011990031001',
	paraf_hierarki: ['Kepala Bidang'],
	peserta: [
		{
			id: 1,
			pegawai_id: 11,
			nama: 'Pegawai Satu',
			nip: '199001012020011001',
			jabatan: 'Analis',
			pangkat_golongan: null,
			urutan: 1
		}
	],
	created_at: '2026-02-02 09:00:00',
	updated_at: '2026-02-02 09:00:00'
};

const response: SuratTugasListResponse = {
	data: [item],
	pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
};

function login(role: string) {
	setUser({
		id: 1,
		pegawai_id: 11,
		nip: '199001012020011001',
		nama: role === 'pegawai' ? 'Pegawai' : 'Admin',
		role,
		is_active: true,
		must_change_password: false
	});
}

describe('SuratTugasBoard', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		login('pegawai');
		vi.mocked(suratTugasService.getAll).mockResolvedValue(response);
		vi.mocked(suratTugasService.exportExcel).mockResolvedValue(undefined);
	});

	afterEach(() => {
		cleanup();
		clear();
	});

	it('role pegawai dapat melihat daftar dan export tanpa tombol mutasi', async () => {
		render(SuratTugasBoard);
		await waitFor(() => expect(screen.getByText('Rapat Koordinasi Bulanan')).toBeInTheDocument());
		expect(screen.getByText('000.1.2.3/1100/DISPAR/2026')).toBeInTheDocument();
		expect(screen.getByText('Surabaya')).toBeInTheDocument();
		expect(screen.getByText('Pegawai Satu')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /Export Excel/i })).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Detail' })).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /Tambah SPT/i })).toHaveAttribute(
			'href',
			'/surat-tugas/tambah'
		);
		expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Hapus' })).not.toBeInTheDocument();
	});

	it('role admin dapat melihat tombol Tambah, Edit, Hapus', async () => {
		login('admin');
		render(SuratTugasBoard);
		await waitFor(() => expect(screen.getByText('Rapat Koordinasi Bulanan')).toBeInTheDocument());
		expect(screen.getByRole('link', { name: /Tambah SPT/i })).toHaveAttribute(
			'href',
			'/surat-tugas/tambah'
		);
		expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
			'href',
			'/surat-tugas/1/edit'
		);
		expect(screen.getByRole('button', { name: 'Hapus' })).toBeInTheDocument();
	});

	it('tombol export memanggil layanan export dengan filter aktif', async () => {
		render(SuratTugasBoard);
		await waitFor(() => expect(screen.getByText('Rapat Koordinasi Bulanan')).toBeInTheDocument());
		await fireEvent.click(screen.getByRole('button', { name: /Export Excel/i }));
		await waitFor(() =>
			expect(suratTugasService.exportExcel).toHaveBeenCalledWith({
				tahun: new Date().getFullYear(),
				q: undefined
			})
		);
	});
});
