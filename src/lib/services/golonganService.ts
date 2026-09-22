import { apiClient } from '../api/client';
import type { Golongan, CreateGolonganRequest, UpdateGolonganRequest } from '../types/golongan';

const ENDPOINT = '/golongan';

export const golonganService = {
    getAll: async (customFetch?: typeof fetch): Promise<Golongan[]> => {
        return apiClient.get(ENDPOINT, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<Golongan> => {
        return apiClient.get(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (data: CreateGolonganRequest): Promise<Golongan> => {
        return apiClient.post(ENDPOINT, data);
    },

    update: async (id: number, data: UpdateGolonganRequest): Promise<Golongan> => {
        return apiClient.put(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<Golongan> => {
        return apiClient.delete(`${ENDPOINT}/${id}`);
    }
};