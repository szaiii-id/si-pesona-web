import { apiClient } from '$lib/api/client';
import type {
    Pegawai,
    CreatePegawaiRequest,
    UpdatePegawaiRequest,
    PegawaiListResponse
} from '$lib/types/pegawai';
import type { UpdateNIPRequest, AuditNIP } from '$lib/types/audit_nip';

const ENDPOINT = '/pegawai';

export const pegawaiService = {
    getAll: async (
        search: string = '',
        page: number = 1,
        limit: number = 10,
        customFetch?: typeof fetch
    ): Promise<PegawaiListResponse> => {
        const params = new URLSearchParams({
            search,
            page: String(page),
            limit: String(limit)
        });
        return apiClient.get<PegawaiListResponse>(`${ENDPOINT}?${params}`, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<Pegawai> => {
        return apiClient.get<Pegawai>(`${ENDPOINT}/${id}`, { customFetch });
    },

    getByNIP: async (nip: string, customFetch?: typeof fetch): Promise<Pegawai> => {
        return apiClient.get<Pegawai>(`${ENDPOINT}/nip/${nip}`, { customFetch });
    },

    create: async (data: CreatePegawaiRequest): Promise<Pegawai> => {
        return apiClient.post<Pegawai>(ENDPOINT, data);
    },

    update: async (id: number, data: UpdatePegawaiRequest): Promise<Pegawai> => {
        return apiClient.put<Pegawai>(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    },

    // ==========================================
    // F1 — Edit NIP + Audit Log
    // ==========================================
    updateNIP: async (id: number, data: UpdateNIPRequest): Promise<Pegawai> => {
        return apiClient.patch<Pegawai>(`${ENDPOINT}/${id}/nip`, data);
    },

    getAuditNIP: async (id: number, customFetch?: typeof fetch): Promise<AuditNIP[]> => {
        return apiClient.get<AuditNIP[]>(`${ENDPOINT}/${id}/audit-nip`, { customFetch });
    }
};