import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import KlasifikasiPicker from './KlasifikasiPicker.svelte';
import { kodeKlasifikasiService } from '$lib/services/kodeKlasifikasiService';
import type { KodeKlasifikasi } from '$lib/types/kodeKlasifikasi';

vi.mock('$lib/services/kodeKlasifikasiService', () => ({
	kodeKlasifikasiService: {
		list: vi.fn(),
		getByKode: vi.fn()
	}
}));

const item: KodeKlasifikasi = {
	id: 1,
	kode: '900.1.3.1',
	parent_kode: '900.1.3',
	uraian: 'Surat Penyedia Dana (SPP, SPM dan SP2D)',
	level: 4,
	rumpun: '900',
	fungsi: 'substantif',
	kata_kunci: 'spp, spm, sp2d',
	is_selectable: true,
	is_favorit: true,
	is_active: true,
	sumber_regulasi: 'Pergub Kalsel 057/2023',
	catatan: '',
	parent_uraian: 'Pelaksanaan Anggaran',
	created_at: '',
	updated_at: ''
};

describe('KlasifikasiPicker', () => {
	beforeAll(() => {
		Element.prototype.animate = vi.fn().mockReturnValue({
			onfinish: vi.fn(),
			cancel: vi.fn(),
			play: vi.fn(),
			finish: vi.fn()
		}) as unknown as typeof Element.prototype.animate;
	});

	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(kodeKlasifikasiService.list).mockResolvedValue({
			data: [item],
			pagination: { page: 1, limit: 30, total: 1, total_pages: 1 }
		});
		vi.mocked(kodeKlasifikasiService.getByKode).mockResolvedValue(item);
	});

	afterEach(() => {
		cleanup();
	});

	it('mencari hanya kode aktif yang dapat dipilih lalu mengisi nilai terpilih', async () => {
		const onchange = vi.fn();
		render(KlasifikasiPicker, {
			props: { id: 'test-picker', value: '', onchange }
		});

		await fireEvent.click(screen.getByRole('button', { name: 'Pilih' }));

		await waitFor(() =>
			expect(screen.getByTestId('klasifikasi-option-900.1.3.1')).toBeInTheDocument()
		);
		const call = vi.mocked(kodeKlasifikasiService.list).mock.calls[0][0];
		expect(call).toMatchObject({ aktif: true, selectable: true, q: undefined });

		await fireEvent.click(screen.getByTestId('klasifikasi-option-900.1.3.1'));
		expect(onchange).toHaveBeenCalledWith(item);
		expect(document.getElementById('test-picker') as HTMLInputElement).toHaveValue(
			'900.1.3.1 — Surat Penyedia Dana (SPP, SPM dan SP2D)'
		);
		expect(screen.getByTestId('klasifikasi-uraian-terpilih')).toHaveTextContent(
			'Surat Penyedia Dana (SPP, SPM dan SP2D)'
		);
	});

	it('mengirim query pencarian dan mempertahankan kode historis yang tidak terdaftar', async () => {
		vi.mocked(kodeKlasifikasiService.getByKode).mockRejectedValue(new Error('tidak ditemukan'));
		render(KlasifikasiPicker, {
			props: { id: 'hist-picker', value: '999.9', snapshotUraian: 'Uraian historis tersimpan' }
		});

		expect(document.getElementById('hist-picker') as HTMLInputElement).toHaveValue('999.9');
		expect(screen.getByTestId('klasifikasi-uraian-terpilih')).toHaveTextContent(
			'Uraian historis tersimpan'
		);
	});

	it('mengosongkan pilihan lewat tombol hapus', async () => {
		const onchange = vi.fn();
		render(KlasifikasiPicker, {
			props: { id: 'clear-picker', value: '900.1.3.1', onchange }
		});

		await waitFor(() =>
			expect(document.getElementById('clear-picker') as HTMLInputElement).toHaveValue(
				'900.1.3.1 — Surat Penyedia Dana (SPP, SPM dan SP2D)'
			)
		);
		await fireEvent.click(screen.getByRole('button', { name: 'Kosongkan kode klasifikasi' }));
		expect(onchange).toHaveBeenCalledWith(null);
		expect(document.getElementById('clear-picker') as HTMLInputElement).toHaveValue('');
	});
});
