import { apiClient, triggerDownload, type DownloadResult } from '../api/client';
import type {
	NextNomorSuratTugas,
	SuratTugas,
	SuratTugasDefaults,
	SuratTugasFilter,
	SuratTugasListResponse,
	SuratTugasPayload
} from '../types/suratTugas';
import type { LaporanPD, LaporanPDPayload } from '../types/perjalananDinas';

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

	submit: async (id: number, alasanAudit = ''): Promise<SuratTugas> => {
		return apiClient.post<SuratTugas>(`${ENDPOINT}/${id}/submit`, { alasan_audit: alasanAudit });
	},
	returnToDraft: async (id: number, catatanRevisi: string): Promise<SuratTugas> => {
		return apiClient.post<SuratTugas>(`${ENDPOINT}/${id}/return`, {
			catatan_revisi: catatanRevisi
		});
	},
	publish: async (id: number, payload: { alasan_audit?: string } = {}): Promise<SuratTugas> => {
		return apiClient.post<SuratTugas>(`${ENDPOINT}/${id}/terbitkan`, payload);
	},
	cancel: async (id: number, alasanBatal: string): Promise<SuratTugas> => {
		return apiClient.post<SuratTugas>(`${ENDPOINT}/${id}/batal`, { alasan_batal: alasanBatal });
	},
	exportExcel: async (filter: SuratTugasFilter = {}): Promise<void> => {
		if (filter.tahun === undefined) filter = { ...filter, tahun: new Date().getFullYear() };
		const query = buildFilterQuery(filter, false);
		const { blob, filename } = await apiClient.download(
			query ? `${ENDPOINT}/export?${query}` : `${ENDPOINT}/export`
		);
		const fallback = `SPT_${filter.tahun}.xlsx`;
		triggerDownload(blob, filename || fallback);
	},

	getLaporan: async (sptId: number, customFetch?: typeof fetch): Promise<LaporanPD> => {
		return apiClient.get<LaporanPD>(`${ENDPOINT}/${sptId}/laporan`, { customFetch });
	},

	saveLaporan: async (sptId: number, payload: LaporanPDPayload): Promise<LaporanPD> => {
		return apiClient.put<LaporanPD>(`${ENDPOINT}/${sptId}/laporan`, payload);
	},

	uploadLaporanFoto: async (
		sptId: number,
		file: File,
		keteranganFoto: string,
		urutan?: number
	): Promise<LaporanPD> => {
		const form = new FormData();
		form.append('file', file, file.name);
		form.append('keterangan_foto', keteranganFoto);
		if (urutan) form.append('urutan', String(urutan));
		return apiClient.upload<LaporanPD>(`${ENDPOINT}/${sptId}/laporan/foto`, form);
	},

	deleteLaporanFoto: async (sptId: number, fotoId: number): Promise<LaporanPD> => {
		return apiClient.delete<LaporanPD>(`${ENDPOINT}/${sptId}/laporan/foto/${fotoId}`);
	},

	dokumenLaporan: async (sptId: number, format: 'docx' | 'pdf'): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${sptId}/laporan/dokumen?format=${format}`);
	},

	downloadLaporanFoto: async (
		sptId: number,
		fotoId: number,
		preview = false
	): Promise<DownloadResult> => {
		return apiClient.download(
			`${ENDPOINT}/${sptId}/laporan/foto/${fotoId}${preview ? '?preview=1' : ''}`
		);
	}
};
