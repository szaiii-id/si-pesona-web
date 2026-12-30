import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '$lib/api/client';
import { previewImport, commitImport } from './pegawaiImportService';

vi.mock('$lib/api/client', () => ({
	apiClient: { upload: vi.fn() }
}));

describe('Pegawai Import Service', () => {
	beforeEach(() => vi.clearAllMocks());

	const file = () => new File(['data'], 'pegawai.xlsx');

	it('previewImport: upload multipart ke endpoint preview', async () => {
		const data = { total: 1, inserted: 1, skipped: 0, errors: [] };
		vi.mocked(apiClient.upload).mockResolvedValueOnce(data);

		const result = await previewImport(file());

		expect(result).toEqual(data);
		const [endpoint, formData] = vi.mocked(apiClient.upload).mock.calls[0];
		expect(endpoint).toBe('/pegawai/import/preview');
		expect(formData).toBeInstanceOf(FormData);
		expect(formData.get('file')).toBeInstanceOf(File);
	});

	it('commitImport: upload multipart ke endpoint import', async () => {
		vi.mocked(apiClient.upload).mockResolvedValueOnce({
			total: 1,
			inserted: 1,
			skipped: 0,
			errors: []
		});

		await commitImport(file());

		expect(vi.mocked(apiClient.upload).mock.calls[0][0]).toBe('/pegawai/import');
	});

	it('meneruskan error dari apiClient', async () => {
		vi.mocked(apiClient.upload).mockRejectedValueOnce(new Error('validasi gagal'));
		await expect(previewImport(file())).rejects.toThrow('validasi gagal');
	});
});
