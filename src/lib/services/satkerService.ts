import { apiClient } from '../api/client';
import type { Satker, CreateSatkerRequest, UpdateSatkerRequest } from '../types/satker';

const ENDPOINT = '/satker';

export const satkerService = {
    // Tambahkan parameter customFetch opsional
    getAll: async (customFetch?: typeof fetch): Promise<Satker[]> => {
        return apiClient.get<Satker[]>(ENDPOINT, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<Satker> => {
        return apiClient.get<Satker>(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (data: CreateSatkerRequest): Promise<Satker> => {
        return apiClient.post<Satker>(ENDPOINT, data);
    },

    update: async (id: number, data: UpdateSatkerRequest): Promise<Satker> => {
        return apiClient.put<Satker>(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    }
};