import { apiClient } from '../api/client';
import type { DownloadResult } from '../api/client';
import type {
	CreateInformasiRequest,
	Informasi,
	InformasiFilter,
	InformasiLampiran,
	InformasiListResponse,
	UpdateInformasiRequest
} from '../types/informasi';

const ENDPOINT = '/informasi';

export const informasiService = {
	getAll: async (
		filter: InformasiFilter = {},
		customFetch?: typeof fetch
	): Promise<InformasiListResponse> => {
		const params = new URLSearchParams();
		if (filter.kategori) params.set('kategori', filter.kategori);
		if (filter.search) params.set('search', filter.search);
		if (filter.page) params.set('page', String(filter.page));
		if (filter.limit) params.set('limit', String(filter.limit));
		const query = params.toString();
		return apiClient.get<InformasiListResponse>(query ? `${ENDPOINT}?${query}` : ENDPOINT, {
			customFetch
		});
	},

	getById: async (id: number, customFetch?: typeof fetch): Promise<Informasi> => {
		return apiClient.get<Informasi>(`${ENDPOINT}/${id}`, { customFetch });
	},

	create: async (data: CreateInformasiRequest): Promise<Informasi> => {
		return apiClient.post<Informasi>(ENDPOINT, data);
	},

	update: async (id: number, data: UpdateInformasiRequest): Promise<Informasi> => {
		return apiClient.put<Informasi>(`${ENDPOINT}/${id}`, data);
	},

	delete: async (id: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${id}`);
	},

	uploadLampiran: async (informasiId: number, files: File[]): Promise<InformasiLampiran[]> => {
		const form = new FormData();
		for (const file of files) form.append('files', file, file.name);
		return apiClient.upload<InformasiLampiran[]>(`${ENDPOINT}/${informasiId}/lampiran`, form);
	},

	deleteLampiran: async (informasiId: number, lampiranId: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${informasiId}/lampiran/${lampiranId}`);
	},

	downloadLampiran: async (
		informasiId: number,
		lampiranId: number,
		preview = false
	): Promise<DownloadResult> => {
		const suffix = preview ? '?preview=1' : '';
		return apiClient.download(`${ENDPOINT}/${informasiId}/lampiran/${lampiranId}${suffix}`);
	}
};
