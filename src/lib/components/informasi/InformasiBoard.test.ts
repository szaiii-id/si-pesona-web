import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import InformasiBoard from './InformasiBoard.svelte';
import { informasiService } from '$lib/services/informasiService';
import { setUser, clear } from '$lib/stores/authStore';
import type { Informasi, InformasiListResponse } from '$lib/types/informasi';

vi.mock('$lib/services/informasiService', () => ({
	informasiService: {
		getAll: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		uploadLampiran: vi.fn(),
		deleteLampiran: vi.fn(),
		downloadLampiran: vi.fn()
	}
}));

const baseItem: Informasi = {
	id: 1,
	kategori: 'pengumuman',
	judul: 'Rapat Koordinasi Bulanan',
	deskripsi: 'Undangan rapat untuk seluruh kepala bidang.',
	catatan: 'Wajib membawa dokumen rapat.',
	pembuat: 'Admin Dinas',
	created_at: '2026-12-10 09:15:00',
	updated_at: '2026-12-10 09:15:00',
	lampiran: [
		{
			id: 11,
			informasi_id: 1,
			nama_asli: 'undangan.pdf',
			mime_type: 'application/pdf',
			ukuran: 1200,
			created_at: '2026-12-10 09:15:00'
		},
		{
			id: 12,
			informasi_id: 1,
			nama_asli: 'lampiran.docx',
			mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
			ukuran: 2048,
			created_at: '2026-12-10 09:15:00'
		}
	]
};

function listResponse(data: Informasi[], total = data.length, page = 1): InformasiListResponse {
	return {
		data,
		pagination: { page, limit: 10, total, total_pages: Math.ceil(total / 10) }
	};
}

function login(role: string) {
	setUser({
		id: 1,
		pegawai_id: 1,
		nip: '199001012020011001',
		nama: role === 'pegawai' ? 'Pegawai' : 'Admin',
		role,
		is_active: true,
		must_change_password: false
	});
}

describe('InformasiBoard', () => {
	beforeAll(() => {
		Element.prototype.animate = vi.fn().mockReturnValue({
			onfinish: vi.fn(),
			cancel: vi.fn(),
			play: vi.fn()
		});
	});

	beforeEach(() => {
		vi.clearAllMocks();
		login('pegawai');
		vi.mocked(informasiService.getAll).mockResolvedValue(listResponse([baseItem]));
	});

	afterEach(() => {
		cleanup();
		clear();
	});

	it('role pegawai hanya bisa membaca, melihat catatan, dan mengunduh lampiran tanpa aksi mutasi', async () => {
		await render(InformasiBoard, { props: { kategori: 'pengumuman' } });
		await waitFor(() => expect(screen.getByText('Rapat Koordinasi Bulanan')).toBeInTheDocument());
		expect(screen.getByText(/Wajib membawa dokumen rapat/)).toBeInTheDocument();
		expect(screen.getByText('undangan.pdf')).toBeInTheDocument();
		expect(screen.getByText('lampiran.docx')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /Tambah Dokumen/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /Edit/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /Hapus/i })).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Lihat' })).toBeInTheDocument();
		expect(screen.getAllByRole('button', { name: 'Unduh' })).toHaveLength(2);
	});

	it('role admin dapat menambah dokumen dan mengunggah lampiran', async () => {
		login('admin');
		vi.mocked(informasiService.getAll).mockResolvedValue(listResponse([]));
		const created = { ...baseItem, id: 5, judul: 'Dokumen Baru', lampiran: [] };
		vi.mocked(informasiService.create).mockResolvedValue(created);
		vi.mocked(informasiService.uploadLampiran).mockResolvedValue([]);

		await render(InformasiBoard, { props: { kategori: 'perpustakaan' } });
		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Tambah Dokumen/i })).toBeInTheDocument()
		);
		await fireEvent.click(screen.getByRole('button', { name: /Tambah Dokumen/i }));
		expect(screen.getByRole('heading', { name: 'Tambah Dokumen' })).toBeInTheDocument();

		await fireEvent.input(screen.getByLabelText(/Judul/i), {
			target: { value: 'Dokumen Baru' }
		});
		await fireEvent.input(screen.getByLabelText(/Deskripsi/i), {
			target: { value: 'Deskripsi dokumen baru' }
		});
		await fireEvent.input(screen.getByLabelText(/Catatan Singkat/i), {
			target: { value: 'Catatan penting' }
		});
		const file = new File(['%PDF-1.4'], 'panduan.pdf', { type: 'application/pdf' });
		const fileInput = document.getElementById('informasi_files') as HTMLInputElement;
		await fireEvent.change(fileInput, { target: { files: [file] } });
		await waitFor(() => expect(screen.getByText(/panduan.pdf/)).toBeInTheDocument());

		await fireEvent.submit(screen.getByRole('button', { name: 'Simpan' }).closest('form')!);

		await waitFor(() => {
			expect(informasiService.create).toHaveBeenCalledWith({
				kategori: 'perpustakaan',
				judul: 'Dokumen Baru',
				deskripsi: 'Deskripsi dokumen baru',
				catatan: 'Catatan penting'
			});
		});
		await waitFor(() => {
			expect(informasiService.uploadLampiran).toHaveBeenCalledWith(5, [file]);
		});
		await waitFor(() =>
			expect(screen.getByText(/Dokumen berhasil ditambahkan/)).toBeInTheDocument()
		);
		expect(informasiService.getAll).toHaveBeenCalledWith({
			kategori: 'perpustakaan',
			search: undefined,
			page: 1,
			limit: 10
		});
	});

	it('menampilkan Tampilkan Lebih Banyak, memuat halaman berikut, dan search mengirim parameter', async () => {
		const second = { ...baseItem, id: 2, judul: 'Dokumen Kedua', lampiran: [] };
		vi.mocked(informasiService.getAll)
			.mockResolvedValueOnce(listResponse([baseItem], 2, 1))
			.mockResolvedValueOnce(listResponse([second], 2, 2))
			.mockResolvedValue(listResponse([second], 1, 1));

		await render(InformasiBoard, { props: { kategori: 'pengumuman' } });
		await waitFor(() => expect(screen.getByText('Rapat Koordinasi Bulanan')).toBeInTheDocument());
		expect(screen.getByRole('button', { name: /Tampilkan Lebih Banyak/i })).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: /Tampilkan Lebih Banyak/i }));
		await waitFor(() => expect(screen.getByText('Dokumen Kedua')).toBeInTheDocument());
		expect(informasiService.getAll).toHaveBeenLastCalledWith({
			kategori: 'pengumuman',
			search: undefined,
			page: 2,
			limit: 10
		});

		await fireEvent.input(screen.getByLabelText('Cari dokumen'), {
			target: { value: 'panduan' }
		});
		await waitFor(
			() =>
				expect(informasiService.getAll).toHaveBeenCalledWith({
					kategori: 'pengumuman',
					search: 'panduan',
					page: 1,
					limit: 10
				}),
			{ timeout: 1500 }
		);
	});

	it('menolak ekstensi file yang tidak diizinkan di form', async () => {
		login('admin');
		vi.mocked(informasiService.getAll).mockResolvedValue(listResponse([]));
		await render(InformasiBoard, { props: { kategori: 'pengumuman' } });
		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Tambah Dokumen/i })).toBeInTheDocument()
		);
		await fireEvent.click(screen.getByRole('button', { name: /Tambah Dokumen/i }));
		const file = new File(['abc'], 'skrip.exe', { type: 'application/octet-stream' });
		const fileInput = document.getElementById('informasi_files') as HTMLInputElement;
		await fireEvent.change(fileInput, { target: { files: [file] } });
		await waitFor(() =>
			expect(
				screen.getByText(/format harus PDF, DOCX, XLSX, PPTX, JPG, atau PNG/)
			).toBeInTheDocument()
		);
	});
});
