import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { kodeKlasifikasiService } from './kodeKlasifikasiService';

vi.mock('../api/client', () => ({
	apiClient: {
		get: vi.fn(),
		post: vi.fn(),
		put: vi.fn(),
		patch: vi.fn(),
		delete: vi.fn(),
		upload: vi.fn(),
		download: vi.fn()
	},
	triggerDownload: vi.fn()
}));

describe('kodeKlasifikasiService', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('membangun query filter pencarian dengan benar', async () => {
		vi.mocked(apiClient.get).mockResolvedValue({
			data: [],
			pagination: { page: 1, limit: 20, total: 0, total_pages: 0 }
		});
		await kodeKlasifikasiService.list({
			q: ' sppd ',
			rumpun: '000',
			aktif: true,
			selectable: true,
			favorit: false,
			page: 2,
			limit: 20
		});
		const [endpoint] = vi.mocked(apiClient.get).mock.calls[0];
		expect(endpoint).toContain('/kode-klasifikasi?');
		expect(endpoint).toContain('q=sppd');
		expect(endpoint).toContain('rumpun=000');
		expect(endpoint).toContain('aktif=true');
		expect(endpoint).toContain('selectable=true');
		expect(endpoint).toContain('favorit=false');
		expect(endpoint).toContain('page=2');
	});

	it('mengunggah pratinjau dan import sebagai multipart field file', async () => {
		vi.mocked(apiClient.upload).mockResolvedValue({
			total: 1,
			create: 1,
			update: 0,
			unchanged: 0,
			error: 0,
			applied: false,
			items: []
		});
		const file = new File(['kode,uraian\n800.1.11.1,Surat Tugas'], 'klasifikasi.csv', {
			type: 'text/csv'
		});
		await kodeKlasifikasiService.previewImport(file);
		const [endpoint, form] = vi.mocked(apiClient.upload).mock.calls[0];
		expect(endpoint).toBe('/kode-klasifikasi/import/preview');
		expect((form as FormData).get('file')).toBeTruthy();

		await kodeKlasifikasiService.import(file);
		expect(vi.mocked(apiClient.upload).mock.calls[1][0]).toBe('/kode-klasifikasi/import');
	});

	it('mengirim PATCH flag dan mengenkode kode di URL', async () => {
		vi.mocked(apiClient.patch).mockResolvedValue({} as never);
		await kodeKlasifikasiService.patch('800.1.11.1', { is_favorit: true });
		expect(apiClient.patch).toHaveBeenCalledWith('/kode-klasifikasi/800.1.11.1', {
			is_favorit: true
		});
	});
});
