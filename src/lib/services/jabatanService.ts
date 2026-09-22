import { apiClient } from '../api/client';
import type { Jabatan, CreateJabatanRequest, UpdateJabatanRequest } from '../types/jabatan';

const ENDPOINT = '/jabatan';

export const jabatanService = {
    getAll: async (customFetch?: typeof fetch): Promise<Jabatan[]> => {
        return apiClient.get(ENDPOINT, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<Jabatan> => {
        return apiClient.get(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (data: CreateJabatanRequest): Promise<Jabatan> => {
        return apiClient.post(ENDPOINT, data);
    },

    update: async (id: number, data: UpdateJabatanRequest): Promise<Jabatan> => {
        return apiClient.put(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<Jabatan> => {
        return apiClient.delete(`${ENDPOINT}/${id}`);
    }
};