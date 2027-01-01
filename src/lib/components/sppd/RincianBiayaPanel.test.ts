import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RincianBiayaPanel from './RincianBiayaPanel.svelte';
import { triggerDownload } from '$lib/api/client';
import { sppdService } from '$lib/services/sppdService';
import type { RincianBiayaResponse } from '$lib/types/perjalananDinas';

vi.mock('$lib/api/client', () => ({
	triggerDownload: vi.fn()
}));
vi.mock('$lib/services/sppdService', () => ({
	sppdService: {
		getRincianBiaya: vi.fn(),
		saveRincianBiaya: vi.fn(),
		ajukanRincianBiaya: vi.fn(),
		setujuiRincianBiaya: vi.fn(),
		revisiRincianBiaya: vi.fn(),
		dokumenRincianBiaya: vi.fn(),
		dokumenDPR: vi.fn()
	}
}));

function buatRincian(flagRiil: boolean): RincianBiayaResponse {
	return {
		id: 1,
		sppd_id: 5,
		kwitansi_id: null,
		tanggal_lampiran: '2026-01-20',
		total_biaya: 100000,
		uang_dibayar_semula: 0,
		sisa_kurang_lebih: 100000,
		kota_tanda_terima: 'Banjarbaru',
		tanggal_tanda_terima: '',
		bendahara_pegawai_id: null,
		bendahara_nama: '',
		bendahara_nip: '',
		penerima_pegawai_id: null,
		penerima_nama: '',
		penerima_label_identitas: 'NIP',
		penerima_nomor_identitas: '',
		penerima_pangkat_golongan: null,
		pa_label: 'Pengguna Anggaran',
		pa_nama: 'Pejabat',
		pa_pangkat_golongan: null,
		pa_nip: '',
		status: 'draft',
		catatan_revisi: '',
		items: [
			{
				id: 10,
				uraian_biaya: 'Transportasi lokal / taksi konvensional tanpa bukti struk',
				qty: 2,
				satuan: 'kali',
				tarif_satuan: 50000,
				jumlah: 100000,
				nilai_bukti_riil: null,
				keterangan: '',
				is_pengeluaran_riil: flagRiil
			}
		],
		jumlah_item_pengeluaran_riil: flagRiil ? 1 : 0,
		created_by: null,
		updated_by: null,
		created_at: '',
		updated_at: '',
		warnings: []
	};
}

describe('RincianBiayaPanel DPR', () => {
	beforeEach(() => vi.clearAllMocks());
	afterEach(() => cleanup());

	it('checkbox Pengeluaran riil terkirim di payload dan badge DPR muncul', async () => {
		const awal = buatRincian(false);
		const tersimpan = buatRincian(true);
		vi.mocked(sppdService.getRincianBiaya).mockResolvedValueOnce(awal);
		vi.mocked(sppdService.saveRincianBiaya).mockResolvedValueOnce(tersimpan);

		render(RincianBiayaPanel, { props: { sppdId: 5, canMutate: true } });
		const checkbox = await screen.findByLabelText('Pengeluaran riil item 1');
		expect(screen.getByRole('button', { name: /Cetak DPR Word/i })).toBeDisabled();
		expect(screen.queryByTestId('badge-dpr')).not.toBeInTheDocument();

		await fireEvent.click(checkbox);
		expect(screen.getByTestId('badge-dpr')).toHaveTextContent('DPR');
		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Rincian Biaya' }));

		await waitFor(() => expect(sppdService.saveRincianBiaya).toHaveBeenCalledTimes(1));
		const payload = vi.mocked(sppdService.saveRincianBiaya).mock.calls[0][1];
		expect(payload.items[0].is_pengeluaran_riil).toBe(true);
		await waitFor(() =>
			expect(screen.getByRole('button', { name: /Cetak DPR Word/i })).toBeEnabled()
		);
	});

	it('tombol cetak DPR aktif saat sudah ada item riil dan mengunduh endpoint DPR', async () => {
		vi.mocked(sppdService.getRincianBiaya).mockResolvedValueOnce(buatRincian(true));
		const blob = new Blob(['pdf']);
		vi.mocked(sppdService.dokumenDPR).mockResolvedValueOnce({
			blob,
			filename: 'dpr_1.pdf'
		});

		render(RincianBiayaPanel, { props: { sppdId: 5, canMutate: false } });
		const btn = await screen.findByRole('button', { name: /Cetak DPR PDF/i });
		await waitFor(() => expect(btn).toBeEnabled());
		expect(screen.getByTestId('badge-dpr')).toBeInTheDocument();

		await fireEvent.click(btn);
		await waitFor(() => expect(sppdService.dokumenDPR).toHaveBeenCalledWith(5, 'pdf'));
		expect(triggerDownload).toHaveBeenCalledWith(blob, 'dpr_1.pdf');
	});
});
