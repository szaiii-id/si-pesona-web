import { apiClient } from '../api/client';
import type {
    KuotaCuti,
    KuotaCutiListResponse,
    KuotaCutiFilter,
    UpdateKuotaCutiRequest,
    TriggerCarryOverRequest
} from '../types/kuota_cuti';

const ENDPOINT = '/kuota-cuti';

export const kuotaCutiService = {
    /**
     * List kuota cuti dengan filter & pagination.
     */
    getAll: async (
        filter: KuotaCutiFilter = {},
        customFetch?: typeof fetch
    ): Promise<KuotaCutiListResponse> => {
        const params = new URLSearchParams();

        if (filter.tahun) params.set('tahun', String(filter.tahun));
        if (filter.pegawai_id) params.set('pegawai_id', String(filter.pegawai_id));
        if (filter.jenis_cuti_id) params.set('jenis_cuti_id', String(filter.jenis_cuti_id));
        if (filter.search) params.set('search', filter.search);
        if (filter.page) params.set('page', String(filter.page));
        if (filter.limit) params.set('limit', String(filter.limit));

        const query = params.toString();
        const url = query ? `${ENDPOINT}?${query}` : ENDPOINT;

        return apiClient.get<KuotaCutiListResponse>(url, { customFetch });
    },

    /**
     * Detail 1 kuota cuti.
     */
    getById: async (id: number, customFetch?: typeof fetch): Promise<KuotaCuti> => {
        return apiClient.get<KuotaCuti>(`${ENDPOINT}/${id}`, { customFetch });
    },

    /**
     * Override manual kuota cuti (admin).
     */
    update: async (id: number, data: UpdateKuotaCutiRequest): Promise<KuotaCuti> => {
        return apiClient.put<KuotaCuti>(`${ENDPOINT}/${id}`, data);
    },

    /**
     * Trigger carry over manual untuk tahun tertentu.
     */
    triggerCarryOver: async (tahun: number): Promise<{ tahun: number; jumlah_pegawai: number }> => {
        const data: TriggerCarryOverRequest = { tahun };
        return apiClient.post(`${ENDPOINT}/carry-over`, data);
    }
};