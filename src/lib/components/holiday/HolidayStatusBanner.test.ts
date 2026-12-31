import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import HolidayStatusBanner from './HolidayStatusBanner.svelte';
import { hariLiburService } from '$lib/services/hariLiburService';
import { setUser, clear } from '$lib/stores/authStore';

vi.mock('$lib/services/hariLiburService', () => ({
	hariLiburService: {
		status: vi.fn(),
		sync: vi.fn()
	}
}));

const baseStatus = {
	sync_configured: true,
	tahun_berjalan: 2026,
	tahun_depan: 2027,
	jumlah_aktif_tahun_berjalan: 0,
	jumlah_aktif_tahun_depan: 0,
	status_sync: 'success',
	last_sync: null
};

function login(role: string) {
	setUser({
		id: 1,
		pegawai_id: 1,
		nip: '199001012020011001',
		nama: 'Pengguna',
		role,
		is_active: true,
		must_change_password: false
	});
}

describe('HolidayStatusBanner', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		cleanup();
		clear();
	});

	it('tidak tampil untuk pegawai', async () => {
		login('pegawai');
		vi.mocked(hariLiburService.status).mockResolvedValue(baseStatus);
		render(HolidayStatusBanner);
		await Promise.resolve();
		expect(hariLiburService.status).not.toHaveBeenCalled();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('menampilkan banner tahun tanpa libur untuk operator dan dapat sync', async () => {
		login('operator');
		vi.mocked(hariLiburService.status).mockResolvedValue(baseStatus);
		vi.mocked(hariLiburService.sync).mockResolvedValue({
			id: 1,
			status: 'success',
			sumber_url: 'https://example.com/feed',
			tahun_target: [2026, 2027],
			jumlah_baru: 4,
			jumlah_diperbarui: 0,
			jumlah_dinonaktifkan: 0,
			jumlah_dilewati_manual: 0,
			pesan_error: '',
			started_at: '',
			finished_at: ''
		});

		render(HolidayStatusBanner);
		await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
		expect(screen.getByText(/2026 dan 2027/)).toBeInTheDocument();

		await fireEvent.click(screen.getByRole('button', { name: /Sinkronkan Sekarang/ }));
		await waitFor(() => expect(hariLiburService.sync).toHaveBeenCalled());
		expect(screen.getByRole('link', { name: /Kelola Hari Libur/ })).toHaveAttribute(
			'href',
			'/master-hari-libur'
		);
	});

	it('tidak menampilkan banner bila data tahun berjalan dan depan lengkap', async () => {
		login('admin');
		vi.mocked(hariLiburService.status).mockResolvedValue({
			...baseStatus,
			jumlah_aktif_tahun_berjalan: 15,
			jumlah_aktif_tahun_depan: 14
		});
		render(HolidayStatusBanner);
		await waitFor(() => expect(hariLiburService.status).toHaveBeenCalled());
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
});
