import { apiClient } from '$lib/api/client';
import type {
    RiwayatGolongan,
    CreateRiwayatGolonganRequest,
    UpdateRiwayatGolonganRequest
} from '$lib/types/riwayat_golongan';

const ENDPOINT = '/riwayat-golongan';
const PEGAWAI_ENDPOINT = '/pegawai';

export const riwayatGolonganService = {
    getByPegawaiID: async (
        pegawaiID: number,
        customFetch?: typeof fetch
    ): Promise<RiwayatGolongan[]> => {
        return apiClient.get<RiwayatGolongan[]>(
            `${PEGAWAI_ENDPOINT}/${pegawaiID}/riwayat-golongan/`,
            { customFetch }
        );
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<RiwayatGolongan> => {
        return apiClient.get<RiwayatGolongan>(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (
        pegawaiID: number,
        data: CreateRiwayatGolonganRequest
    ): Promise<RiwayatGolongan> => {
        return apiClient.post<RiwayatGolongan>(
            `${PEGAWAI_ENDPOINT}/${pegawaiID}/riwayat-golongan/`,
            data
        );
    },

    update: async (
        id: number,
        data: UpdateRiwayatGolonganRequest
    ): Promise<RiwayatGolongan> => {
        return apiClient.put<RiwayatGolongan>(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    }
};