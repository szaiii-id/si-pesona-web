import { apiClient } from '$lib/api/client';
import type {
    RiwayatJabatan,
    CreateRiwayatJabatanRequest,
    UpdateRiwayatJabatanRequest
} from '$lib/types/riwayat_jabatan';

const ENDPOINT = '/riwayat-jabatan';
const PEGAWAI_ENDPOINT = '/pegawai';

export const riwayatJabatanService = {
    getByPegawaiID: async (
        pegawaiID: number,
        customFetch?: typeof fetch
    ): Promise<RiwayatJabatan[]> => {
        return apiClient.get<RiwayatJabatan[]>(
            `${PEGAWAI_ENDPOINT}/${pegawaiID}/riwayat-jabatan/`,
            { customFetch }
        );
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<RiwayatJabatan> => {
        return apiClient.get<RiwayatJabatan>(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (
        pegawaiID: number,
        data: CreateRiwayatJabatanRequest
    ): Promise<RiwayatJabatan> => {
        return apiClient.post<RiwayatJabatan>(
            `${PEGAWAI_ENDPOINT}/${pegawaiID}/riwayat-jabatan/`,
            data
        );
    },

    update: async (
        id: number,
        data: UpdateRiwayatJabatanRequest
    ): Promise<RiwayatJabatan> => {
        return apiClient.put<RiwayatJabatan>(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    }
};