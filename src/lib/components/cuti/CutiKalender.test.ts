import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import CutiKalender from './CutiKalender.svelte';
import { cutiKalenderService } from '$lib/services/cutiKalenderService';
import { hariLiburService } from '$lib/services/hariLiburService';
import { setUser, clear } from '$lib/stores/authStore';
import type { CutiKalenderResponse, CutiKalenderEvent } from '$lib/types/cuti_kalender';

vi.mock('$lib/services/cutiKalenderService', () => ({
	cutiKalenderService: { getKalender: vi.fn() }
}));

vi.mock('$lib/services/hariLiburService', () => ({
	hariLiburService: { list: vi.fn() }
}));

const baseSummary = { total_pegawai: 2, total_pengajuan: 4 };

function event(
	partial: Partial<CutiKalenderEvent> & Pick<CutiKalenderEvent, 'event_key' | 'nama'>
): CutiKalenderEvent {
	return {
		event_key: partial.event_key,
		id: partial.id,
		pegawai_id: partial.pegawai_id,
		nama: partial.nama,
		nip: partial.nip,
		jabatan: partial.jabatan,
		satuan_kerja: partial.satuan_kerja ?? 'SMA Negeri 1 Contoh',
		jenis_cuti_id: partial.jenis_cuti_id,
		jenis_cuti_kode: partial.jenis_cuti_kode ?? 'TAHUNAN',
		jenis_cuti_nama: partial.jenis_cuti_nama ?? 'Cuti Tahunan',
		tanggal_mulai: partial.tanggal_mulai ?? '2026-12-10',
		tanggal_selesai: partial.tanggal_selesai ?? '2026-12-10',
		durasi_nilai: partial.durasi_nilai,
		satuan_durasi: partial.satuan_durasi,
		status: partial.status,
		is_milik_sendiri: partial.is_milik_sendiri ?? false
	};
}

const adminResponse: CutiKalenderResponse = {
	mulai: '2026-11-30',
	selesai: '2027-01-10',
	summary: {
		...baseSummary,
		per_jenis: [{ jenis_cuti_id: 1, kode: 'TAHUNAN', nama: 'Cuti Tahunan', jumlah: 3 }]
	},
	events: [
		event({
			event_key: 'pengajuan-1',
			id: 1,
			pegawai_id: 10,
			nama: 'Budi Santoso',
			nip: '199001012020011001',
			jabatan: 'Guru',
			jenis_cuti_id: 1,
			tanggal_mulai: '2026-12-10',
			tanggal_selesai: '2026-12-12',
			durasi_nilai: 3,
			satuan_durasi: 'hari_kerja',
			status: 'aktif'
		}),
		event({
			event_key: 'pengajuan-2',
			id: 2,
			pegawai_id: 11,
			nama: 'Siti Aminah',
			jenis_cuti_kode: 'SAKIT',
			jenis_cuti_nama: 'Cuti Sakit',
			tanggal_mulai: '2026-12-10',
			tanggal_selesai: '2026-12-10'
		}),
		event({
			event_key: 'pengajuan-3',
			id: 3,
			pegawai_id: 12,
			nama: 'Andi Wijaya',
			jenis_cuti_kode: 'BESAR',
			jenis_cuti_nama: 'Cuti Besar',
			tanggal_mulai: '2026-12-10',
			tanggal_selesai: '2026-12-10'
		})
	]
};

const pegawaiResponse: CutiKalenderResponse = {
	mulai: '2026-11-30',
	selesai: '2027-01-10',
	summary: { total_pegawai: 2, total_pengajuan: 3 },
	events: [
		event({
			event_key: 'rekan-1',
			nama: 'Budi Santoso',
			jenis_cuti_kode: 'CUTI',
			jenis_cuti_nama: 'Cuti',
			tanggal_mulai: '2026-12-10',
			tanggal_selesai: '2026-12-10',
			is_milik_sendiri: false
		}),
		event({
			event_key: 'pengajuan-9',
			id: 9,
			pegawai_id: 1,
			nama: 'Siti Aminah',
			nip: '199001012020011001',
			jabatan: 'Guru',
			jenis_cuti_id: 2,
			jenis_cuti_kode: 'SAKIT',
			jenis_cuti_nama: 'Cuti Sakit',
			tanggal_mulai: '2026-12-10',
			tanggal_selesai: '2026-12-10',
			is_milik_sendiri: true
		})
	]
};

function login(role: string) {
	setUser({
		id: 1,
		pegawai_id: role === 'pegawai' ? 1 : 99,
		nip: '199001012020011001',
		nama: role === 'pegawai' ? 'Siti Aminah' : 'Admin',
		role,
		is_active: true,
		must_change_password: false
	});
}

async function renderCalendar(width = 1024) {
	Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
	return render(CutiKalender, {
		props: {
			satuanKerjaList: [
				{
					id: 1,
					nama_satuan_kerja: 'SMA Negeri 1 Contoh',
					alias: null,
					parent_id: null,
					parent_nama: null,
					parent_alias: null,
					child_count: 0,
					pegawai_count: 10,
					created_at: '',
					updated_at: ''
				}
			],
			jenisCutiList: [
				{
					id: 1,
					kode: 'TAHUNAN',
					nama: 'Cuti Tahunan',
					keterangan: '',
					is_active: true,
					kuota: [],
					created_at: '',
					updated_at: ''
				}
			]
		}
	});
}

describe('CutiKalender', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// Bekukan tanggal agar kalender default tidak bergantung pada tanggal sistem.
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date(2026, 11, 10, 10, 0, 0));
		vi.mocked(cutiKalenderService.getKalender).mockResolvedValue(adminResponse);
		vi.mocked(hariLiburService.list).mockResolvedValue([]);
		login('admin');
	});

	afterEach(() => {
		cleanup();
		clear();
		vi.useRealTimers();
	});

	it('menampilkan kalender bulanan admin dengan ringkasan, chip +N lainnya, dan panel detail', async () => {
		const { container } = await renderCalendar();
		await waitFor(() => {
			expect(screen.getByTestId('summary-total-pegawai')).toHaveTextContent('2');
		});
		expect(screen.getByTestId('summary-per-jenis')).toHaveTextContent('Cuti Tahunan: 3');
		expect(screen.getByLabelText('Filter jenis cuti')).toBeInTheDocument();

		// Navigasi ke Desember 2026 (grid mencakup Nov 30 2026 – Jan 10 2027).
		await fireEvent.change(screen.getByLabelText('Pilih tahun'), { target: { value: '2026' } });
		await fireEvent.change(screen.getByLabelText('Pilih bulan'), { target: { value: '11' } });
		await waitFor(() => {
			expect(cutiKalenderService.getKalender).toHaveBeenCalledWith(
				expect.objectContaining({
					mulai: '2026-11-30',
					selesai: '2027-01-10',
					bulan: '2026-12'
				})
			);
		});

		const dayCell = container.querySelector<HTMLButtonElement>('[data-date="2026-12-10"]')!;
		expect(dayCell).toHaveTextContent('+1 lainnya');
		expect(dayCell).toHaveTextContent('Budi Santoso');

		await fireEvent.click(dayCell);
		const detail = screen.getByTestId('day-detail');
		expect(detail).toHaveTextContent('Kamis, 10 Desember 2026');
		expect(detail).toHaveTextContent('Budi Santoso');
		expect(detail).toHaveTextContent('Siti Aminah');
		expect(detail).toHaveTextContent('Andi Wijaya');
		const links = screen.getAllByRole('link', { name: /Lihat detail cuti/i });
		expect(links.length).toBe(3);
		expect(links[0]).toHaveAttribute('href', '/cuti/1');
	});

	it('memuat hari libur multi-tahun pada batas Desember–Januari', async () => {
		await renderCalendar();
		await waitFor(() => {
			expect(hariLiburService.list).toHaveBeenCalledWith({ tahun: 2026, is_aktif: true });
			expect(hariLiburService.list).toHaveBeenCalledWith({ tahun: 2027, is_aktif: true });
		});
	});

	it('default agenda di mobile dan bisa toggle ke bulan', async () => {
		await renderCalendar(375);
		await waitFor(() => expect(screen.getByTestId('agenda-view')).toBeInTheDocument());
		expect(screen.queryByTestId('month-view')).not.toBeInTheDocument();
		expect(screen.getByTestId('agenda-view')).toHaveTextContent('Kamis, 10 Desember 2026');

		await fireEvent.click(screen.getByRole('button', { name: 'Bulan' }));
		expect(screen.getByTestId('month-view')).toBeInTheDocument();
	});

	it('role pegawai: masking netral, tanpa filter jenis, tanpa tautan detail rekan', async () => {
		login('pegawai');
		vi.mocked(cutiKalenderService.getKalender).mockResolvedValue(pegawaiResponse);
		await renderCalendar();

		await waitFor(() => expect(screen.getByTestId('summary-total-pegawai')).toHaveTextContent('2'));
		expect(screen.queryByLabelText('Filter jenis cuti')).not.toBeInTheDocument();
		expect(screen.queryByTestId('summary-per-jenis')).not.toBeInTheDocument();
		expect(screen.getByPlaceholderText('Cari nama pegawai...')).toBeInTheDocument();
		expect(cutiKalenderService.getKalender).toHaveBeenCalledWith(
			expect.not.objectContaining({ jenis_cuti_id: expect.anything() })
		);

		const cell = document.querySelector<HTMLButtonElement>('[data-date="2026-12-10"]')!;
		await fireEvent.click(cell);
		const detail = screen.getByTestId('day-detail');
		expect(detail).toHaveTextContent('Budi Santoso');
		expect(detail).toHaveTextContent('Cuti');
		expect(detail).toHaveTextContent('Siti Aminah');
		expect(detail).toHaveTextContent('Cuti Sakit');

		const rekanCard = detail.querySelector('article[data-event-key="rekan-1"]');
		expect(rekanCard).toHaveClass('bg-slate-50/70');
		expect(rekanCard).not.toHaveTextContent('Cuti Sakit');
		expect(rekanCard?.querySelector('a')).toBeNull();

		const links = screen.getAllByRole('link', { name: /Lihat detail cuti/i });
		expect(links).toHaveLength(1);
		expect(links[0]).toHaveAttribute('href', '/cuti/9');
	});
});
