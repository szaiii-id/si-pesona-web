import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient, triggerDownload } from '$lib/api/client';
import { exportKuotaCuti, downloadTemplateKuotaCuti } from './kuotaCutiExportService';

vi.mock('$lib/api/client', () => ({
	apiClient: { download: vi.fn() },
	triggerDownload: vi.fn()
}));

describe('Kuota Cuti Export Service', () => {
	beforeEach(() => vi.clearAllMocks());

	it('exportKuotaCuti: download endpoint export', async () => {
		const blob = new Blob(['xlsx']);
		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob,
			filename: 'kuota.xlsx'
		});

		await exportKuotaCuti();

		expect(apiClient.download).toHaveBeenCalledWith('/kuota-cuti/export');
		expect(triggerDownload).toHaveBeenCalledWith(blob, 'kuota.xlsx');
	});

	it('exportKuotaCuti: memakai fallback filename', async () => {
		const blob = new Blob(['xlsx']);
		vi.mocked(apiClient.download).mockResolvedValueOnce({ blob, filename: null });

		await exportKuotaCuti();

		expect(triggerDownload).toHaveBeenCalledWith(blob, 'kuota-cuti-export.xlsx');
	});

	it('downloadTemplateKuotaCuti: download template', async () => {
		const blob = new Blob(['xlsx']);
		vi.mocked(apiClient.download).mockResolvedValueOnce({ blob, filename: null });

		await downloadTemplateKuotaCuti();

		expect(apiClient.download).toHaveBeenCalledWith('/kuota-cuti/import/template');
		expect(triggerDownload).toHaveBeenCalledWith(blob, 'kuota-cuti-template.xlsx');
	});

	it('meneruskan error dari apiClient', async () => {
		vi.mocked(apiClient.download).mockRejectedValueOnce(new Error('HTTP Error: 500'));
		await expect(exportKuotaCuti()).rejects.toThrow('HTTP Error: 500');
	});
});
