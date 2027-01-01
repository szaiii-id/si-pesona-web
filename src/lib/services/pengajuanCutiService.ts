import { apiClient } from '../api/client';
import type {
	PengajuanCuti,
	PengajuanCutiListResponse,
	PengajuanCutiFilter,
	CreatePengajuanCutiRequest,
	UpdatePengajuanCutiRequest
} from '../types/pengajuan_cuti';
import type {
	CutiFormSchema,
	LampiranFileInput,
	PreviewDurasiRequest,
	PreviewDurasiResponse
} from '../types/cuti_form';

const ENDPOINT = '/cuti';

export const pengajuanCutiService = {
	/**
	 * List pengajuan cuti dengan filter & pagination.
	 */
	getAll: async (
		filter: PengajuanCutiFilter = {},
		customFetch?: typeof fetch
	): Promise<PengajuanCutiListResponse> => {
		const params = new URLSearchParams();

		if (filter.pegawai_id) params.set('pegawai_id', String(filter.pegawai_id));
		if (filter.jenis_cuti_id) params.set('jenis_cuti_id', String(filter.jenis_cuti_id));
		if (filter.status) params.set('status', filter.status);
		if (filter.tanggal_dari) params.set('tanggal_dari', filter.tanggal_dari);
		if (filter.tanggal_sampai) params.set('tanggal_sampai', filter.tanggal_sampai);
		if (filter.search) params.set('search', filter.search);
		if (filter.page) params.set('page', String(filter.page));
		if (filter.limit) params.set('limit', String(filter.limit));

		const query = params.toString();
		const url = query ? `${ENDPOINT}?${query}` : ENDPOINT;

		return apiClient.get<PengajuanCutiListResponse>(url, { customFetch });
	},

	/**
	 * Detail 1 pengajuan cuti.
	 */
	getById: async (id: number, customFetch?: typeof fetch): Promise<PengajuanCuti> => {
		return apiClient.get<PengajuanCuti>(`${ENDPOINT}/${id}`, { customFetch });
	},

	/**
	 * Buat pengajuan cuti baru. Jika ada lampiran gunakan multipart.
	 */
	create: async (
		data: CreatePengajuanCutiRequest,
		lampiran: LampiranFileInput[] = []
	): Promise<PengajuanCuti> => {
		if (lampiran.length === 0) {
			return apiClient.post<PengajuanCuti>(ENDPOINT, data);
		}
		const formData = new FormData();
		formData.append('data', JSON.stringify(data));
		appendLampiran(formData, lampiran);
		return apiClient.upload<PengajuanCuti>(ENDPOINT, formData);
	},

	/**
	 * Update pengajuan cuti. Jika ada lampiran baru gunakan multipart.
	 */
	update: async (
		id: number,
		data: UpdatePengajuanCutiRequest,
		lampiran: LampiranFileInput[] = []
	): Promise<PengajuanCuti> => {
		if (lampiran.length === 0) {
			return apiClient.put<PengajuanCuti>(`${ENDPOINT}/${id}`, data);
		}
		const formData = new FormData();
		formData.append('data', JSON.stringify(data));
		appendLampiran(formData, lampiran);
		return apiClient.uploadPut<PengajuanCuti>(`${ENDPOINT}/${id}`, formData);
	},

	getFormSchema: async (
		jenisCutiId: number,
		customFetch?: typeof fetch
	): Promise<CutiFormSchema> => {
		return apiClient.get<CutiFormSchema>(`/jenis-cuti/${jenisCutiId}/form-schema`, {
			customFetch
		});
	},

	previewDurasi: async (payload: PreviewDurasiRequest): Promise<PreviewDurasiResponse> => {
		return apiClient.post<PreviewDurasiResponse>(`${ENDPOINT}/preview-durasi`, payload);
	},

	/**
	 * Hapus (soft delete) pengajuan cuti.
	 */
	submit: async (id: number, alasanAudit = ''): Promise<PengajuanCuti> => {
		return apiClient.post<PengajuanCuti>(`${ENDPOINT}/${id}/submit`, { alasan_audit: alasanAudit });
	},
	returnToDraft: async (id: number, catatanRevisi: string): Promise<PengajuanCuti> => {
		return apiClient.post<PengajuanCuti>(`${ENDPOINT}/${id}/return`, {
			catatan_revisi: catatanRevisi
		});
	},
	publish: async (
		id: number,
		payload: { nomor_urut?: string; alasan_audit?: string } = {}
	): Promise<PengajuanCuti> => {
		return apiClient.post<PengajuanCuti>(`${ENDPOINT}/${id}/terbitkan`, payload);
	},
	cancel: async (id: number, alasanBatal: string): Promise<PengajuanCuti> => {
		return apiClient.post<PengajuanCuti>(`${ENDPOINT}/${id}/batal`, { alasan_batal: alasanBatal });
	},
	delete: async (id: number): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${id}`);
	}
};

function appendLampiran(formData: FormData, lampiran: LampiranFileInput[]): void {
	for (const item of lampiran) {
		formData.append(`lampiran_${item.kategori}`, item.file, item.file.name);
	}
}
