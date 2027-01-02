import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, triggerDownload } from '$lib/api/client';
import { laporanKeuanganService } from './laporanKeuanganService';

vi.mock('$lib/api/client', () => ({
	apiClient: { download: vi.fn() },
	triggerDownload: vi.fn()
}));

describe('laporanKeuanganService', () => {
	beforeEach(() => vi.clearAllMocks());

	it('export Rekap Rincian Biaya memakai parameter dan fallback nama file', async () => {
		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob: new Blob(['x']),
			filename: null
		});
		await laporanKeuanganService.exportRekapRincianBiaya({ tahun: 2026 });
		expect(apiClient.download).toHaveBeenCalledWith(
			'/laporan/rekap-rincian-biaya/export/excel?tahun=2026&include_batal=true&include_pending=false'
		);
		expect(triggerDownload).toHaveBeenCalledWith(expect.any(Blob), 'Rekap_Rincian_Biaya_2026.xlsx');
	});
});
