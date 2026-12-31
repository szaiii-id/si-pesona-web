import { apiClient, type DownloadResult } from '../api/client';
import type {
	Kwitansi,
	KwitansiFilter,
	KwitansiListResponse,
	KwitansiPayload
} from '../types/kwitansi';

const ENDPOINT = '/kwitansi';

function buildQuery(filter: KwitansiFilter): string {
	const params = new URLSearchParams();
	if (filter.tahun !== undefined && String(filter.tahun).trim() !== '') {
		params.set('tahun', String(filter.tahun));
	}
	if (filter.status?.trim()) params.set('status', filter.status.trim());
	if (filter.q?.trim()) params.set('q', filter.q.trim());
	if (filter.page) params.set('page', String(filter.page));
	if (filter.limit) params.set('limit', String(filter.limit));
	return params.toString();
}

export const kwitansiService = {
	list: async (
		filter: KwitansiFilter = {},
		customFetch?: typeof fetch
	): Promise<KwitansiListResponse> => {
		const query = buildQuery(filter);
		return apiClient.get<KwitansiListResponse>(query ? `${ENDPOINT}?${query}` : ENDPOINT, {
			customFetch
		});
	},

	getById: async (id: number, customFetch?: typeof fetch): Promise<Kwitansi> => {
		return apiClient.get<Kwitansi>(`${ENDPOINT}/${id}`, { customFetch });
	},

	create: async (payload: KwitansiPayload): Promise<Kwitansi> => {
		return apiClient.post<Kwitansi>(ENDPOINT, payload);
	},

	update: async (id: number, payload: KwitansiPayload): Promise<Kwitansi> => {
		return apiClient.put<Kwitansi>(`${ENDPOINT}/${id}`, payload);
	},

	setRincian: async (id: number, rincianBiayaIds: number[]): Promise<Kwitansi> => {
		return apiClient.put<Kwitansi>(`${ENDPOINT}/${id}/rincian-biaya`, {
			rincian_biaya_ids: rincianBiayaIds
		});
	},

	verifikasiPPK: async (id: number): Promise<Kwitansi> => {
		return apiClient.post<Kwitansi>(`${ENDPOINT}/${id}/verifikasi-ppk`);
	},

	setujuiPA: async (id: number): Promise<Kwitansi> => {
		return apiClient.post<Kwitansi>(`${ENDPOINT}/${id}/setujui-pa`);
	},

	lunaskan: async (
		id: number,
		noBku: string,
		tanggalBku: string,
		tanggalLunas?: string
	): Promise<Kwitansi> => {
		return apiClient.post<Kwitansi>(`${ENDPOINT}/${id}/lunaskan`, {
			no_bku: noBku,
			tanggal_bku: tanggalBku,
			tanggal_lunas: tanggalLunas || undefined
		});
	},

	batal: async (id: number, alasanBatal: string): Promise<Kwitansi> => {
		return apiClient.post<Kwitansi>(`${ENDPOINT}/${id}/batal`, {
			alasan_batal: alasanBatal
		});
	},

	dokumen: async (id: number, format: 'docx' | 'pdf'): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${id}/dokumen?format=${format}`);
	}
};
