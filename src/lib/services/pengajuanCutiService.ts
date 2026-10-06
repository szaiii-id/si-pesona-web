import { apiClient } from '../api/client';
import type {
    PengajuanCuti,
    PengajuanCutiListResponse,
    PengajuanCutiFilter,
    CreatePengajuanCutiRequest,
    UpdatePengajuanCutiRequest
} from '../types/pengajuan_cuti';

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
     * Buat pengajuan cuti baru.
     */
    create: async (data: CreatePengajuanCutiRequest): Promise<PengajuanCuti> => {
        return apiClient.post<PengajuanCuti>(ENDPOINT, data);
    },

    /**
     * Update pengajuan cuti.
     */
    update: async (id: number, data: UpdatePengajuanCutiRequest): Promise<PengajuanCuti> => {
        return apiClient.put<PengajuanCuti>(`${ENDPOINT}/${id}`, data);
    },

    /**
     * Hapus (soft delete) pengajuan cuti.
     */
    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    }
};