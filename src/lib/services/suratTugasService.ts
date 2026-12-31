import { apiClient, triggerDownload, type DownloadResult } from '../api/client';
import type {
	NextNomorSuratTugas,
	SuratTugas,
	SuratTugasDefaults,
	SuratTugasFilter,
	SuratTugasListResponse,
	SuratTugasPayload
} from '../types/suratTugas';

const ENDPOINT = '/surat-tugas';

function buildFilterQuery(filter: SuratTugasFilter, withPagination = true): string {
	const params = new URLSearchParams();
	if (filter.tahun !== undefined && String(filter.tahun).trim() !== '') {
		params.set('tahun', String(filter.tahun));
	}
	if (filter.q?.trim()) params.set('q', filter.q.trim());
	if (withPagination) {
		if (filter.page) params.set('page', String(filter.page));
		if (filter.limit) params.set('limit', String(filter.limit));
	}
	return params.toString();
}

export const suratTugasService = {
	getAll: async (
		filter: SuratTugasFilter = {},
		customFetch?: typeof fetch
	): Promise<SuratTugasListResponse> => {
		const query = buildFilterQuery(filter);
		return apiClient.get<SuratTugasListResponse>(query ? `${ENDPOINT}?${query}` : ENDPOINT, {
			customFetch
		});
	},

	getById: async (id: number, customFetch?: typeof fetch): Promise<SuratTugas> => {
		return apiClient.get<SuratTugas>(`${ENDPOINT}/${id}`, { customFetch });
	},

	nextNomor: async (
		tanggal: string,
		tahun?: number,
		customFetch?: typeof fetch
	): Promise<NextNomorSuratTugas> => {
		const params = new URLSearchParams({ tanggal });
		if (tahun && Number.isInteger(tahun)) params.set('tahun', String(tahun));
		return apiClient.get<NextNomorSuratTugas>(`${ENDPOINT}/next-nomor?${params.toString()}`, {
			customFetch
		});
	},

	defaults: async (pegawaiID: number, customFetch?: typeof fetch): Promise<SuratTugasDefaults> => {
		return apiClient.get<SuratTugasDefaults>(
			`${ENDPOINT}/defaults?pegawai_id=${encodeURIComponent(String(pegawaiID))}`,
			{ customFetch }
		);
	},

	create: async (payload: SuratTugasPayload): Promise<SuratTugas> => {
		return apiClient.post<SuratTugas>(ENDPOINT, payload);
	},

	update: async (id: number, payload: SuratTugasPayload): Promise<SuratTugas> => {
		return apiClient.put<SuratTugas>(`${ENDPOINT}/${id}`, payload);
	},

	delete: async (id: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${id}`);
	},

	cetak: async (id: number, format: 'docx' | 'pdf'): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${id}/cetak?format=${format}`);
	},

	exportExcel: async (filter: SuratTugasFilter = {}): Promise<void> => {
		const query = buildFilterQuery(filter, false);
		const { blob, filename } = await apiClient.download(
			query ? `${ENDPOINT}/export?${query}` : `${ENDPOINT}/export`
		);
		const fallback = `register_spt_${filter.tahun ? filter.tahun : 'semua'}.xlsx`;
		triggerDownload(blob, filename || fallback);
	}
};
