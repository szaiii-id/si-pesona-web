import { apiClient } from '../api/client';
import type { DownloadResult } from '../api/client';
import type { LampiranCuti } from '../types/cuti_form';

const ENDPOINT = '/cuti';

export const lampiranCutiService = {
	list: async (pengajuanId: number, customFetch?: typeof fetch): Promise<LampiranCuti[]> => {
		return apiClient.get<LampiranCuti[]>(`${ENDPOINT}/${pengajuanId}/lampiran`, { customFetch });
	},

	upload: async (pengajuanId: number, kategori: string, file: File): Promise<LampiranCuti> => {
		const formData = new FormData();
		formData.append('kategori', kategori);
		formData.append('file', file, file.name);
		return apiClient.upload<LampiranCuti>(`${ENDPOINT}/${pengajuanId}/lampiran`, formData);
	},

	download: async (pengajuanId: number, lampiranId: number): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${pengajuanId}/lampiran/${lampiranId}`);
	},

	delete: async (pengajuanId: number, lampiranId: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${pengajuanId}/lampiran/${lampiranId}`);
	}
};
