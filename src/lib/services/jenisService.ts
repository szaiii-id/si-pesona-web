import { apiClient } from '../api/client';
import type { Jenis, CreateJenisRequest, UpdateJenisRequest } from '../types/jenis';

const ENDPOINT = '/jenis';

export const jenisService = {
    // Tambahkan parameter customFetch opsional untuk keperluan SSR (load function) di SvelteKit
    getAll: async (customFetch?: typeof fetch): Promise<Jenis[]> => {
        return apiClient.get<Jenis[]>(ENDPOINT, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<Jenis> => {
        return apiClient.get<Jenis>(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (data: CreateJenisRequest): Promise<Jenis> => {
        return apiClient.post<Jenis>(ENDPOINT, data);
    },

    update: async (id: number, data: UpdateJenisRequest): Promise<Jenis> => {
        return apiClient.put<Jenis>(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    }
};