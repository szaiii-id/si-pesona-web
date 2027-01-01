import { apiClient, triggerDownload } from '../api/client';
import type {
	AuditInternal,
	JenisSurat,
	NextNomorSurat,
	NomorSurat,
	NomorSuratFilter,
	NomorSuratListResponse,
	NomorSuratPayload
} from '../types/nomorSurat';

const ENDPOINT = '/nomor-surat';

function buildQuery(filter: NomorSuratFilter): string {
	const params = new URLSearchParams();
	if (filter.tahun !== undefined && String(filter.tahun).trim() !== '')
		params.set('tahun', String(filter.tahun));
	if (filter.bulan !== undefined && String(filter.bulan).trim() !== '')
		params.set('bulan', String(filter.bulan));
	if (filter.status) params.set('status', filter.status);
	if (filter.q?.trim()) params.set('q', filter.q.trim());
	if (filter.page) params.set('page', String(filter.page));
	if (filter.limit) params.set('limit', String(filter.limit));
	return params.toString();
}

export const nomorSuratService = {
	listJenis: async (customFetch?: typeof fetch): Promise<JenisSurat[]> => {
		const res = await apiClient.get<{ data: JenisSurat[] }>('/jenis-surat', {
			customFetch
		});
		return res.data ?? [];
	},

	list: async (
		jenis: string,
		filter: NomorSuratFilter = {},
		customFetch?: typeof fetch
	): Promise<NomorSuratListResponse> => {
		const query = buildQuery(filter);
		return apiClient.get<NomorSuratListResponse>(
			query ? `${ENDPOINT}/${jenis}?${query}` : `${ENDPOINT}/${jenis}`,
			{ customFetch }
		);
	},

	getById: async (jenis: string, id: number, customFetch?: typeof fetch): Promise<NomorSurat> => {
		return apiClient.get<NomorSurat>(`${ENDPOINT}/${jenis}/${id}`, { customFetch });
	},

	getAudit: async (jenis: string, id: number): Promise<AuditInternal[]> => {
		const res = await apiClient.get<{ data: AuditInternal[] }>(`${ENDPOINT}/${jenis}/${id}/audit`);
		return res.data ?? [];
	},

	nextNumber: async (jenis: string, tanggal?: string, tahun?: number): Promise<NextNomorSurat> => {
		const params = new URLSearchParams();
		if (tanggal) params.set('tanggal', tanggal);
		else if (tahun) params.set('tahun', String(tahun));
		const query = params.toString();
		return apiClient.get<NextNomorSurat>(
			query ? `${ENDPOINT}/${jenis}/next-number?${query}` : `${ENDPOINT}/${jenis}/next-number`
		);
	},

	create: async (jenis: string, payload: NomorSuratPayload): Promise<NomorSurat> => {
		return apiClient.post<NomorSurat>(`${ENDPOINT}/${jenis}`, payload);
	},

	update: async (jenis: string, id: number, payload: NomorSuratPayload): Promise<NomorSurat> => {
		return apiClient.put<NomorSurat>(`${ENDPOINT}/${jenis}/${id}`, payload);
	},

	delete: async (jenis: string, id: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${jenis}/${id}`);
	},

	publish: async (
		jenis: string,
		id: number,
		payload: { nomor_urut?: string; alasan_audit?: string } = {}
	): Promise<NomorSurat> => {
		return apiClient.post<NomorSurat>(`${ENDPOINT}/${jenis}/${id}/terbitkan`, payload);
	},

	submit: async (jenis: string, id: number, alasanAudit = ''): Promise<NomorSurat> => {
		return apiClient.post<NomorSurat>(`${ENDPOINT}/${jenis}/${id}/submit`, {
			alasan_audit: alasanAudit
		});
	},

	returnToDraft: async (jenis: string, id: number, catatanRevisi: string): Promise<NomorSurat> => {
		return apiClient.post<NomorSurat>(`${ENDPOINT}/${jenis}/${id}/return`, {
			catatan_revisi: catatanRevisi
		});
	},

	cancel: async (jenis: string, id: number, alasanBatal: string): Promise<NomorSurat> => {
		return apiClient.post<NomorSurat>(`${ENDPOINT}/${jenis}/${id}/batal`, {
			alasan_batal: alasanBatal
		});
	},

	uploadLampiran: async (jenis: string, id: number, file: File): Promise<NomorSurat> => {
		const formData = new FormData();
		formData.append('file', file, file.name);
		return apiClient.upload<NomorSurat>(`${ENDPOINT}/${jenis}/${id}/lampiran`, formData);
	},

	downloadLampiran: async (
		jenis: string,
		id: number,
		preview = false
	): Promise<{ blob: Blob; filename: string | null }> => {
		return apiClient.download(`${ENDPOINT}/${jenis}/${id}/lampiran${preview ? '?preview=1' : ''}`);
	},

	deleteLampiran: async (jenis: string, id: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${jenis}/${id}/lampiran`);
	},

	exportExcel: async (jenis: string, tahun: number, includeBatal = true): Promise<void> => {
		const params = new URLSearchParams({ tahun: String(tahun) });
		if (includeBatal) params.set('include_batal', 'true');
		const { blob, filename } = await apiClient.download(
			`${ENDPOINT}/${jenis}/export/excel?${params.toString()}`
		);
		const fallback =
			jenis === 'spt'
				? `SPT_${tahun}.xlsx`
				: jenis === 'sppd'
					? `SPPD_${tahun}.xlsx`
					: `${jenis}_${tahun}.xlsx`;
		triggerDownload(blob, filename || fallback);
	}
};
