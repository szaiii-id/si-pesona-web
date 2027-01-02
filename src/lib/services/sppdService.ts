import { apiClient, triggerDownload, type DownloadResult } from '../api/client';
import type {
	GenerateSppdFromSptPayload,
	Sppd,
	SppdBatchResponse,
	SppdFilter,
	SppdLembar,
	SppdListResponse,
	SppdPayload
} from '../types/sppd';
import type {
	BuktiPerjalanan,
	BuktiUploadPayload,
	RincianBiayaPayload,
	RincianBiayaResponse
} from '../types/perjalananDinas';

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

	submit: async (id: number, alasanAudit = ''): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/submit`, { alasan_audit: alasanAudit });
	},
	returnToDraft: async (id: number, catatanRevisi: string): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/return`, { catatan_revisi: catatanRevisi });
	},
	publish: async (id: number, payload: { alasan_audit?: string } = {}): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/terbitkan`, payload);
	},

	finish: async (id: number): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/selesai`);
	},

	cancel: async (id: number, alasanBatal: string): Promise<Sppd> => {
		return apiClient.post<Sppd>(`${ENDPOINT}/${id}/batal`, {
			alasan_batal: alasanBatal
		});
	},

	dokumen: async (
		id: number,
		format: 'docx' | 'pdf',
		lembar: SppdLembar = '1'
	): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${id}/dokumen?format=${format}&lembar=${lembar}`);
	},

	exportExcel: async (tahun: number, includeBatal = true): Promise<void> => {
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
	},

	getRincianBiaya: async (sppdId: number): Promise<RincianBiayaResponse> => {
		return apiClient.get<RincianBiayaResponse>(`${ENDPOINT}/${sppdId}/rincian-biaya`);
	},

	saveRincianBiaya: async (
		sppdId: number,
		payload: RincianBiayaPayload
	): Promise<RincianBiayaResponse> => {
		return apiClient.put<RincianBiayaResponse>(`${ENDPOINT}/${sppdId}/rincian-biaya`, payload);
	},

	ajukanRincianBiaya: async (sppdId: number): Promise<RincianBiayaResponse> => {
		return apiClient.post<RincianBiayaResponse>(`${ENDPOINT}/${sppdId}/rincian-biaya/ajukan`);
	},

	setujuiRincianBiaya: async (sppdId: number): Promise<RincianBiayaResponse> => {
		return apiClient.post<RincianBiayaResponse>(`${ENDPOINT}/${sppdId}/rincian-biaya/setujui`);
	},

	revisiRincianBiaya: async (
		sppdId: number,
		catatanRevisi: string
	): Promise<RincianBiayaResponse> => {
		return apiClient.post<RincianBiayaResponse>(`${ENDPOINT}/${sppdId}/rincian-biaya/revisi`, {
			catatan_revisi: catatanRevisi
		});
	},

	dokumenRincianBiaya: async (sppdId: number, format: 'docx' | 'pdf'): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${sppdId}/rincian-biaya/dokumen?format=${format}`);
	},

	dokumenDPR: async (sppdId: number, format: 'docx' | 'pdf'): Promise<DownloadResult> => {
		return apiClient.download(`${ENDPOINT}/${sppdId}/rincian-biaya/dpr?format=${format}`);
	},

	listBukti: async (sppdId: number): Promise<BuktiPerjalanan[]> => {
		const res = await apiClient.get<BuktiPerjalanan[]>(`${ENDPOINT}/${sppdId}/bukti`);
		return res ?? [];
	},

	uploadBukti: async (
		sppdIds: number[],
		file: File,
		payload: BuktiUploadPayload
	): Promise<BuktiPerjalanan> => {
		const form = new FormData();
		form.append('file', file, file.name);
		form.append('keterangan_bukti', payload.keterangan_bukti);
		if (payload.tanggal_bukti) form.append('tanggal_bukti', payload.tanggal_bukti);
		if (payload.nominal_bukti !== null && payload.nominal_bukti !== undefined) {
			form.append('nominal_bukti', String(payload.nominal_bukti));
		}
		if (payload.nomor_referensi) form.append('nomor_referensi', payload.nomor_referensi);
		if (payload.surat_tugas_id) form.append('surat_tugas_id', String(payload.surat_tugas_id));
		if (payload.rincian_biaya_item_id) {
			form.append('rincian_biaya_item_id', String(payload.rincian_biaya_item_id));
		}
		for (const id of payload.sppd_ids ?? sppdIds) {
			form.append('sppd_ids[]', String(id));
		}
		return apiClient.upload<BuktiPerjalanan>('/bukti-perjalanan', form);
	},

	tautkanBukti: async (
		buktiId: number,
		sppdIds: number[],
		rincianBiayaItemId?: number | null
	): Promise<BuktiPerjalanan> => {
		return apiClient.post<BuktiPerjalanan>(`/bukti-perjalanan/${buktiId}/tautkan`, {
			sppd_ids: sppdIds,
			rincian_biaya_item_id: rincianBiayaItemId ?? undefined
		});
	},

	deleteBukti: async (buktiId: number): Promise<void> => {
		return apiClient.delete<void>(`/bukti-perjalanan/${buktiId}`);
	},

	downloadBukti: async (buktiId: number, preview = false): Promise<DownloadResult> => {
		return apiClient.download(`/bukti-perjalanan/${buktiId}${preview ? '?preview=1' : ''}`);
	}
};

export function sppdDokumenFilename(
	identifier: number | string,
	format: 'docx' | 'pdf',
	lembar: SppdLembar
): string {
	const suffix = lembar === '2' ? '-lembar-2' : lembar === 'all' ? '-lengkap' : '';
	return `sppd_${identifier}${suffix}.${format}`;
}
