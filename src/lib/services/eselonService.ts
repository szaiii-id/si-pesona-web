import { apiClient } from '$lib/api/client';
import type { Eselon, CreateEselonRequest, UpdateEselonRequest } from '$lib/types/eselon';

const ENDPOINT = '/eselon';

export const eselonService = {
    // Tambahkan parameter customFetch opsional untuk keperluan SSR (load function) di SvelteKit
    getAll: async (customFetch?: typeof fetch): Promise<Eselon[]> => {
        return apiClient.get<Eselon[]>(ENDPOINT, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<Eselon> => {
        return apiClient.get<Eselon>(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (data: CreateEselonRequest): Promise<Eselon> => {
        return apiClient.post<Eselon>(ENDPOINT, data);
    },

    update: async (id: number, data: UpdateEselonRequest): Promise<Eselon> => {
        return apiClient.put<Eselon>(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    }
};