import { apiClient } from '../api/client';
import type { DownloadResult } from '../api/client';
import type {
	CreateHariLiburRequest,
	HariLibur,
	HariLiburFilter,
	HariLiburImportResult,
	HariLiburStatus,
	HariLiburSyncLog,
	UpdateHariLiburRequest
} from '../types/hari_libur';

const ENDPOINT = '/hari-libur';

export const hariLiburService = {
	list: async (filter: HariLiburFilter = {}, customFetch?: typeof fetch): Promise<HariLibur[]> => {
		const params = new URLSearchParams();
		if (filter.tahun) params.set('tahun', String(filter.tahun));
		if (filter.jenis) params.set('jenis', filter.jenis);
		if (filter.sumber) params.set('sumber', filter.sumber);
		if (filter.is_aktif !== undefined && filter.is_aktif !== null) {
			params.set('is_aktif', String(filter.is_aktif));
		}
		if (filter.q) params.set('q', filter.q);
		const query = params.toString();
		return apiClient.get<HariLibur[]>(query ? `${ENDPOINT}?${query}` : ENDPOINT, { customFetch });
	},

	status: async (customFetch?: typeof fetch): Promise<HariLiburStatus> => {
		return apiClient.get<HariLiburStatus>(`${ENDPOINT}/status`, { customFetch });
	},

	create: async (data: CreateHariLiburRequest): Promise<HariLibur> => {
		return apiClient.post<HariLibur>(ENDPOINT, data);
	},

	update: async (id: number, data: UpdateHariLiburRequest): Promise<HariLibur> => {
		return apiClient.put<HariLibur>(`${ENDPOINT}/${id}`, data);
	},

	setAktif: async (id: number, isAktif: boolean): Promise<HariLibur> => {
		return apiClient.patch<HariLibur>(`${ENDPOINT}/${id}/aktif`, { is_aktif: isAktif });
	},

	delete: async (id: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${id}`);
	},

	sync: async (tahun?: number[]): Promise<HariLiburSyncLog> => {
		return apiClient.post<HariLiburSyncLog>(`${ENDPOINT}/sync`, tahun ? { tahun } : {});
	},

	downloadTemplate: async (): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/template`);
	},

	importExcel: async (file: File): Promise<HariLiburImportResult> => {
		const form = new FormData();
		form.append('file', file, file.name);
		return apiClient.upload<HariLiburImportResult>(`${ENDPOINT}/import`, form);
	},

	importICS: async (file: File): Promise<HariLiburImportResult> => {
		const form = new FormData();
		form.append('file', file, file.name);
		return apiClient.upload<HariLiburImportResult>(`${ENDPOINT}/import-ics`, form);
	}
};
