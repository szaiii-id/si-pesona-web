import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '$lib/api/client';
import { previewImportKuotaCuti, commitImportKuotaCuti } from './kuotaCutiImportService';

vi.mock('$lib/api/client', () => ({
	apiClient: { upload: vi.fn() }
}));

describe('Kuota Cuti Import Service', () => {
	beforeEach(() => vi.clearAllMocks());

	const file = () => new File(['data'], 'kuota.xlsx');

	it('previewImportKuotaCuti: upload multipart ke endpoint preview', async () => {
		const data = { total: 1, inserted: 1, skipped: 0, errors: [] };
		vi.mocked(apiClient.upload).mockResolvedValueOnce(data);

		const result = await previewImportKuotaCuti(file());

		expect(result).toEqual(data);
		const [endpoint, formData] = vi.mocked(apiClient.upload).mock.calls[0];
		expect(endpoint).toBe('/kuota-cuti/import/preview');
		expect(formData).toBeInstanceOf(FormData);
		expect(formData.get('file')).toBeInstanceOf(File);
	});

	it('commitImportKuotaCuti: upload multipart ke endpoint import', async () => {
		vi.mocked(apiClient.upload).mockResolvedValueOnce({
			total: 1,
			inserted: 1,
			skipped: 0,
			errors: []
		});

		await commitImportKuotaCuti(file());

		expect(vi.mocked(apiClient.upload).mock.calls[0][0]).toBe('/kuota-cuti/import');
	});

	it('meneruskan error dari apiClient', async () => {
		vi.mocked(apiClient.upload).mockRejectedValueOnce(new Error('validasi gagal'));
		await expect(previewImportKuotaCuti(file())).rejects.toThrow('validasi gagal');
	});
});
