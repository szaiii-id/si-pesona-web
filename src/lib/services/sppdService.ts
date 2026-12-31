import { apiClient, triggerDownload, type DownloadResult } from '../api/client';
import type {
	GenerateSppdFromSptPayload,
	Sppd,
	SppdBatchResponse,
	SppdFilter,
	SppdListResponse,
	SppdPayload
} from '../types/sppd';

const ENDPOINT = '/sppd';

function buildQuery(filter: SppdFilter, withPagination = true): string {
	const params = new URLSearchParams();
	if (filter.tahun !== undefined && String(filter.tahun).trim() !== '') {
		params.set('tahun', String(filter.tahun));
	}
	if (filter.bulan !== undefined && String(filter.bulan).trim() !== '') {
		params.set('bulan', String(filter.bulan));
	}
	if (filter.status?.trim()) params.set('status', filter.status.trim());
	if (filter.q?.trim()) params.set('q', filter.q.trim());
	if (filter.surat_tugas_id) params.set('surat_tugas_id', String(filter.surat_tugas_id));
	if (withPagination) {
		if (filter.page) params.set('page', String(filter.page));
		if (filter.limit) params.set('limit', String(filter.limit));
	}
	return params.toString();
}

export const sppdService = {
	list: async (filter: SppdFilter = {}, customFetch?: typeof fetch): Promise<SppdListResponse> => {
		const query = buildQuery(filter);
		return apiClient.get<SppdListResponse>(query ? `${ENDPOINT}?${query}` : ENDPOINT, {
			customFetch
		});
	},

	getById: async (id: number, customFetch?: typeof fetch): Promise<Sppd> => {
		return apiClient.get<Sppd>(`${ENDPOINT}/${id}`, { customFetch });
	},

	create: async (payload: SppdPayload): Promise<Sppd> => {
		return apiClient.post<Sppd>(ENDPOINT, payload);
	},

	update: async (id: number, payload: SppdPayload): Promise<Sppd> => {
		return apiClient.put<Sppd>(`${ENDPOINT}/${id}`, payload);
	},

	delete: async (id: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${id}`);
	},

	publish: async (id: number): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/terbitkan`);
	},

	finish: async (id: number): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/selesai`);
	},

	cancel: async (id: number, alasanBatal: string): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/batal`, {
			alasan_batal: alasanBatal
		});
	},

	dokumen: async (id: number, format: 'docx' | 'pdf'): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${id}/dokumen?format=${format}`);
	},

	exportExcel: async (tahun: number, includeBatal = false): Promise<void> => {
		const params = new URLSearchParams({ tahun: String(tahun) });
		if (includeBatal) params.set('include_batal', 'true');
		const { blob, filename } = await apiClient.download(
			`${ENDPOINT}/export/excel?${params.toString()}`
		);
		triggerDownload(blob, filename || `SPPD_${tahun}.xlsx`);
	},

	generateFromSpt: async (
		sptId: number,
		payload: GenerateSppdFromSptPayload
	): Promise<SppdBatchResponse> => {
		return apiClient.post<SppdBatchResponse>(`/surat-tugas/${sptId}/generate-sppd`, payload);
	}
};
