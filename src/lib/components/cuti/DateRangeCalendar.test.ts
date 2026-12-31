import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import DateRangeCalendar from './DateRangeCalendar.svelte';
import { hariLiburService } from '$lib/services/hariLiburService';
import type { HariLibur } from '$lib/types/hari_libur';
import {
	addDaysLocal,
	addMonthsClamped,
	formatLocalDate,
	formatTanggalPendek,
	tanggalHariIni
} from '$lib/utils/tanggal';

vi.mock('$lib/services/hariLiburService', () => ({
	hariLiburService: {
		list: vi.fn()
	}
}));

function buatHariLibur(
	partial: Partial<HariLibur> & Pick<HariLibur, 'id' | 'tanggal' | 'nama'>
): HariLibur {
	return {
		id: partial.id,
		tanggal: partial.tanggal,
		nama: partial.nama,
		jenis: partial.jenis ?? 'nasional',
		sumber: partial.sumber ?? 'manual',
		is_aktif: partial.is_aktif ?? true,
		updated_by: null,
		created_at: '2026-01-01 00:00:00',
		updated_at: '2026-01-01 00:00:00'
	};
}

async function renderCalendar(props: Record<string, unknown> = {}) {
	return render(DateRangeCalendar, {
		props: {
			start: '2026-12-15',
			end: '2026-12-15',
			mode: 'edit',
			...props
		}
	});
}

describe('DateRangeCalendar', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(hariLiburService.list).mockResolvedValue([]);
	});

	afterEach(() => {
		cleanup();
	});

	it('mode tambah default memilih hari ini 1 hari memakai tanggal lokal', async () => {
		const today = tanggalHariIni();
		const { container } = render(DateRangeCalendar, { props: { mode: 'add' } });

		await waitFor(() => {
			expect(screen.getByTestId('range-summary')).toHaveTextContent(formatTanggalPendek(today));
		});
		const todayCell = container.querySelector<HTMLButtonElement>(`[data-date="${today}"]`);
		expect(todayCell).toBeTruthy();
		expect(todayCell).toHaveClass('bg-blue-600');
		expect(todayCell).toHaveAttribute('aria-pressed', 'true');
		expect(formatLocalDate(new Date(2026, 0, 15, 23, 59, 0))).toBe('2026-01-15');
	});

	it('mode edit mempertahankan rentang dan membuka bulan tanggal mulai tersimpan', async () => {
		const { container } = await renderCalendar({
			start: '2026-11-10',
			end: '2026-11-12',
			mode: 'edit'
		});

		expect(screen.getByLabelText('Pilih bulan')).toHaveValue('10');
		expect(screen.getByLabelText('Pilih tahun')).toHaveValue('2026');
		expect(screen.getByTestId('range-summary')).toHaveTextContent('10 Nov 2026 – 12 Nov 2026');
		expect(container.querySelector('[data-date="2026-11-10"]')).toHaveClass('rounded-l-lg');
		expect(container.querySelector('[data-date="2026-11-11"]')).toHaveClass('bg-blue-100');
		expect(container.querySelector('[data-date="2026-11-12"]')).toHaveClass('rounded-r-lg');
		expect(container.querySelector('[data-date="2026-11-09"]')).not.toHaveAttribute(
			'aria-pressed',
			'true'
		);
	});

	it('interaksi klik pertama, kedua, lebih kecil dari start, dan klik ketiga', async () => {
		const { container } = await renderCalendar();
		const cell = (iso: string) =>
			container.querySelector<HTMLButtonElement>(`[data-date="${iso}"]`)!;

		// Klik pertama -> 1 hari, masuk status memilih tanggal akhir.
		await fireEvent.click(cell('2026-12-15'));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('15 Des 2026');
		expect(screen.getByText(/Pilih tanggal selesai/i)).toBeTruthy();

		// Klik kedua >= start -> rentang 15–16 selesai.
		await fireEvent.click(cell('2026-12-16'));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('15 Des 2026 – 16 Des 2026');
		expect(cell('2026-12-15')).toHaveClass('rounded-l-lg');
		expect(cell('2026-12-16')).toHaveClass('rounded-r-lg');

		// Klik ketiga setelah rentang lengkap -> reset 1 hari baru dan memilih tanggal akhir.
		await fireEvent.click(cell('2026-12-20'));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('20 Des 2026');
		expect(screen.getByText(/Pilih tanggal selesai/i)).toBeTruthy();

		// Klik kedua lebih kecil dari start -> jadikan awal baru, tetap memilih tanggal akhir.
		await fireEvent.click(cell('2026-12-10'));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('10 Des 2026');
		expect(screen.getByText(/Pilih tanggal selesai/i)).toBeTruthy();
		await fireEvent.click(cell('2026-12-12'));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('10 Des 2026 – 12 Des 2026');
	});

	it('menampilkan hover preview rentang saat memilih tanggal akhir', async () => {
		const { container } = await renderCalendar();
		const cell = (iso: string) =>
			container.querySelector<HTMLButtonElement>(`[data-date="${iso}"]`)!;

		await fireEvent.click(cell('2026-12-15'));
		await fireEvent.mouseEnter(cell('2026-12-18'));
		expect(cell('2026-12-15')).toHaveClass('rounded-l-lg');
		expect(cell('2026-12-16')).toHaveClass('bg-blue-50');
		expect(cell('2026-12-18')).toHaveClass('bg-blue-200');
	});

	it('membedakan visual nasional, cuti bersama, akhir pekan, dan baris nonaktif', async () => {
		vi.mocked(hariLiburService.list).mockImplementation(async (filter = {}) => {
			if (filter.tahun !== 2026) return [];
			return [
				buatHariLibur({
					id: 1,
					tanggal: '2026-12-24',
					nama: 'Cuti Bersama Uji',
					jenis: 'cuti_bersama'
				}),
				buatHariLibur({
					id: 2,
					tanggal: '2026-12-25',
					nama: 'Hari Raya Natal',
					jenis: 'nasional'
				}),
				buatHariLibur({
					id: 3,
					tanggal: '2026-12-23',
					nama: 'Libur Nonaktif',
					jenis: 'nasional',
					is_aktif: false
				})
			];
		});
		const { container } = await renderCalendar();

		await waitFor(() => {
			expect(container.querySelector('[data-date="2026-12-25"]')).toHaveAttribute(
				'data-holiday',
				'nasional'
			);
		});

		const nasional = container.querySelector<HTMLButtonElement>('[data-date="2026-12-25"]')!;
		expect(nasional).toHaveClass('bg-red-50', 'text-red-600');
		expect(nasional.querySelector('[data-indicator="nasional"]')).toBeTruthy();
		expect(nasional).toHaveAttribute('title', expect.stringContaining('Hari Raya Natal'));

		const cutiBersama = container.querySelector<HTMLButtonElement>('[data-date="2026-12-24"]')!;
		expect(cutiBersama).toHaveClass('bg-amber-50', 'text-amber-700');
		expect(cutiBersama.querySelector('[data-indicator="cuti_bersama"]')).toBeTruthy();

		const nonaktif = container.querySelector<HTMLButtonElement>('[data-date="2026-12-23"]')!;
		expect(nonaktif).toHaveAttribute('data-holiday', '');
		expect(nonaktif).not.toHaveClass('bg-red-50');
		expect(nonaktif.querySelector('[data-indicator]')).toBeNull();

		const sabtu = container.querySelector<HTMLButtonElement>('[data-date="2026-12-26"]')!;
		expect(sabtu).toHaveClass('text-red-400');
		expect(sabtu).not.toHaveClass('bg-red-50');
		expect(sabtu.querySelector('[data-indicator]')).toBeNull();

		const minggu = container.querySelector<HTMLButtonElement>('[data-date="2026-12-27"]')!;
		expect(minggu).toHaveClass('text-red-400');
	});

	it('mempertahankan warna merah akhir pekan di dalam rentang terpilih', async () => {
		const { container } = await renderCalendar();
		const cell = (iso: string) =>
			container.querySelector<HTMLButtonElement>(`[data-date="${iso}"]`)!;

		// 25 Des Jumat - 27 Des Minggu: 26 Sabtu dan 27 Minggu berada di rentang terpilih.
		await fireEvent.click(cell('2026-12-25'));
		await fireEvent.click(cell('2026-12-27'));

		expect(cell('2026-12-25')).toHaveClass('bg-blue-600', 'text-white');
		expect(cell('2026-12-26')).toHaveClass('bg-blue-100', 'text-red-600');
		expect(cell('2026-12-27')).toHaveClass('bg-blue-600', 'text-red-200');
		// Endpoint Jumat tetap putih, bukan merah.
		expect(cell('2026-12-25')).not.toHaveClass('text-red-200');
	});

	it('mempertahankan titik indikator libur di dalam rentang terpilih', async () => {
		vi.mocked(hariLiburService.list).mockResolvedValue([
			buatHariLibur({
				id: 2,
				tanggal: '2026-12-25',
				nama: 'Hari Raya Natal',
				jenis: 'nasional'
			})
		]);
		const { container } = await renderCalendar();
		const cell = (iso: string) =>
			container.querySelector<HTMLButtonElement>(`[data-date="${iso}"]`)!;

		await waitFor(() => expect(cell('2026-12-25')).toHaveAttribute('data-holiday', 'nasional'));
		await fireEvent.click(cell('2026-12-24'));
		await fireEvent.click(cell('2026-12-25'));

		expect(cell('2026-12-25')).toHaveClass('bg-blue-600');
		expect(cell('2026-12-25').querySelector('[data-indicator="nasional"]')).toBeTruthy();
	});

	it('tanggal libur dan akhir pekan tetap dapat diklik', async () => {
		vi.mocked(hariLiburService.list).mockResolvedValue([
			buatHariLibur({
				id: 2,
				tanggal: '2026-12-25',
				nama: 'Hari Raya Natal',
				jenis: 'nasional'
			})
		]);
		const { container } = await renderCalendar();
		const cell = (iso: string) =>
			container.querySelector<HTMLButtonElement>(`[data-date="${iso}"]`)!;
		await waitFor(() => expect(cell('2026-12-25')).toHaveAttribute('data-holiday', 'nasional'));

		expect(cell('2026-12-25')).not.toBeDisabled();
		expect(cell('2026-12-26')).not.toBeDisabled();
		await fireEvent.click(cell('2026-12-25'));
		await fireEvent.click(cell('2026-12-27'));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('25 Des 2026 – 27 Des 2026');
	});

	it('memuat hari libur multi-tahun di perbatasan Desember–Januari dan memakai cache', async () => {
		await renderCalendar();
		await waitFor(() => {
			expect(hariLiburService.list).toHaveBeenCalledWith({ tahun: 2026, is_aktif: true });
			expect(hariLiburService.list).toHaveBeenCalledWith({ tahun: 2027, is_aktif: true });
		});
		const jumlahAwal = vi.mocked(hariLiburService.list).mock.calls.length;

		await fireEvent.click(screen.getByRole('button', { name: 'Bulan berikutnya' }));
		expect(screen.getByLabelText('Pilih bulan')).toHaveValue('0');
		expect(screen.getByLabelText('Pilih tahun')).toHaveValue('2027');
		await Promise.resolve();
		expect(vi.mocked(hariLiburService.list).mock.calls.length).toBe(jumlahAwal);
	});

	it('menampilkan daftar libur bulan aktif dan memperbarui saat navigasi bulan', async () => {
		vi.mocked(hariLiburService.list).mockImplementation(async (filter = {}) => {
			if (filter.tahun !== 2026) return [];
			return [
				buatHariLibur({
					id: 1,
					tanggal: '2026-12-24',
					nama: 'Cuti Bersama Uji',
					jenis: 'cuti_bersama'
				}),
				buatHariLibur({
					id: 2,
					tanggal: '2026-12-25',
					nama: 'Hari Raya Natal',
					jenis: 'nasional'
				})
			];
		});
		await renderCalendar();

		await waitFor(() => {
			const list = screen.getByTestId('month-holidays');
			expect(list).toHaveTextContent('Cuti Bersama Uji');
			expect(list).toHaveTextContent('Hari Raya Natal');
			expect(list).toHaveTextContent('24 Des 2026');
			expect(list).toHaveTextContent('25 Des 2026');
		});

		await fireEvent.click(screen.getByRole('button', { name: 'Bulan berikutnya' }));
		await waitFor(() => {
			expect(screen.getByText(/Hari Libur Januari 2027/i)).toBeTruthy();
			expect(screen.getByTestId('month-holidays-empty')).toBeInTheDocument();
		});
	});

	it('me-refresh cache dan memuat ulang tahun terlihat saat refreshKey berubah', async () => {
		vi.mocked(hariLiburService.list).mockResolvedValue([]);
		const { rerender } = await renderCalendar();

		await waitFor(() => {
			expect(hariLiburService.list).toHaveBeenCalledWith({ tahun: 2026, is_aktif: true });
			expect(hariLiburService.list).toHaveBeenCalledWith({ tahun: 2027, is_aktif: true });
		});
		const awal = vi.mocked(hariLiburService.list).mock.calls.length;

		vi.mocked(hariLiburService.list).mockResolvedValue([
			buatHariLibur({
				id: 9,
				tanggal: '2026-12-25',
				nama: 'Hasil Sync Baru',
				jenis: 'nasional'
			})
		]);
		await rerender({
			start: '2026-12-15',
			end: '2026-12-15',
			mode: 'edit',
			refreshKey: 1
		});

		await waitFor(() => {
			expect(vi.mocked(hariLiburService.list).mock.calls.length).toBeGreaterThan(awal);
		});
		await waitFor(() => {
			expect(screen.getByTestId('month-holidays')).toHaveTextContent('Hasil Sync Baru');
		});
	});

	it('fetch gagal tidak memblokir input tanggal', async () => {
		vi.mocked(hariLiburService.list).mockRejectedValue(new Error('network error'));
		const { container } = await renderCalendar();
		const cell = container.querySelector<HTMLButtonElement>('[data-date="2026-12-16"]')!;
		await waitFor(() => expect(hariLiburService.list).toHaveBeenCalled());
		await fireEvent.click(cell);
		expect(screen.getByTestId('range-summary')).toHaveTextContent('16 Des 2026');
	});

	it('shortcut durasi bulan/tahun aman di akhir bulan', async () => {
		const { rerender } = await renderCalendar({
			start: '2026-01-31',
			end: '2026-01-31',
			mode: 'edit',
			satuanDurasi: 'bulan'
		});
		expect(screen.getByRole('button', { name: '+1 Bulan' })).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: '+1 Bulan' }));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('31 Jan 2026 – 27 Feb 2026');

		await rerender({
			start: '2024-02-29',
			end: '2024-02-29',
			mode: 'edit',
			satuanDurasi: 'tahun'
		});
		expect(screen.getByRole('button', { name: '+1 Tahun' })).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: '+1 Tahun' }));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('29 Feb 2024 – 27 Feb 2025');
		expect(addMonthsClamped('2026-01-31', 1)).toBe('2026-02-28');
		expect(addDaysLocal('2026-02-28', -1)).toBe('2026-02-27');
	});

	it('shortcut +6 Bulan dari 24 Des 2026 berakhir 23 Jun 2027 (bukan 24 Jun)', async () => {
		const { rerender } = await renderCalendar({
			start: '2026-12-24',
			end: '2026-12-24',
			mode: 'edit',
			satuanDurasi: 'bulan'
		});
		await fireEvent.click(screen.getByRole('button', { name: '+6 Bulan' }));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('24 Des 2026 – 23 Jun 2027');

		await rerender({
			start: '2026-12-24',
			end: '2026-12-24',
			mode: 'edit',
			satuanDurasi: 'bulan'
		});
		await fireEvent.click(screen.getByRole('button', { name: '+3 Bulan' }));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('24 Des 2026 – 23 Mar 2027');

		await rerender({
			start: '2027-01-01',
			end: '2027-01-01',
			mode: 'edit',
			satuanDurasi: 'tahun'
		});
		await fireEvent.click(screen.getByRole('button', { name: '+1 Tahun' }));
		expect(screen.getByTestId('range-summary')).toHaveTextContent('1 Jan 2027 – 31 Des 2027');
	});

	it('menampilkan error validasi per field', async () => {
		await renderCalendar({
			startError: 'Tanggal mulai wajib diisi.',
			endError: 'Tanggal selesai tidak boleh sebelum tanggal mulai.'
		});
		expect(screen.getByText('Tanggal mulai wajib diisi.')).toBeInTheDocument();
		expect(
			screen.getByText('Tanggal selesai tidak boleh sebelum tanggal mulai.')
		).toBeInTheDocument();
	});
});
