import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient, triggerDownload } from '$lib/api/client';
import { exportPegawai, downloadTemplate } from './pegawaiExportService';

vi.mock('$lib/api/client', () => ({
	apiClient: { download: vi.fn() },
	triggerDownload: vi.fn()
}));

describe('Pegawai Export Service', () => {
	beforeEach(() => vi.clearAllMocks());

	it('exportPegawai: download endpoint export dan trigger file', async () => {
		const blob = new Blob(['xlsx']);
		vi.mocked(apiClient.download).mockResolvedValueOnce({
			blob,
			filename: 'pegawai.xlsx'
		});

		await exportPegawai('budi');

		expect(apiClient.download).toHaveBeenCalledWith('/pegawai/export?search=budi');
		expect(triggerDownload).toHaveBeenCalledWith(blob, 'pegawai.xlsx');
	});

	it('exportPegawai: memakai fallback filename', async () => {
		const blob = new Blob(['xlsx']);
		vi.mocked(apiClient.download).mockResolvedValueOnce({ blob, filename: null });

		await exportPegawai();

		expect(triggerDownload).toHaveBeenCalledWith(blob, 'pegawai-export.xlsx');
	});

	it('downloadTemplate: memakai endpoint template', async () => {
		const blob = new Blob(['xlsx']);
		vi.mocked(apiClient.download).mockResolvedValueOnce({ blob, filename: null });

		await downloadTemplate();

		expect(apiClient.download).toHaveBeenCalledWith('/pegawai/import/template');
		expect(triggerDownload).toHaveBeenCalledWith(blob, 'pegawai-template.xlsx');
	});

	it('meneruskan error dari apiClient', async () => {
		vi.mocked(apiClient.download).mockRejectedValueOnce(new Error('HTTP Error: 403'));
		await expect(exportPegawai()).rejects.toThrow('HTTP Error: 403');
	});
});
