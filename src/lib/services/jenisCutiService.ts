import { apiClient } from '../api/client';
import type {
    JenisCuti,
    CreateJenisCutiRequest,
    UpdateJenisCutiRequest
} from '../types/jenis_cuti';

const ENDPOINT = '/jenis-cuti';

export const jenisCutiService = {
    getAll: async (customFetch?: typeof fetch): Promise<JenisCuti[]> => {
        return apiClient.get(ENDPOINT, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<JenisCuti> => {
        return apiClient.get(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (data: CreateJenisCutiRequest): Promise<JenisCuti> => {
        return apiClient.post(ENDPOINT, data);
    },

    update: async (id: number, data: UpdateJenisCutiRequest): Promise<JenisCuti> => {
        return apiClient.put(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<JenisCuti> => {
        return apiClient.delete(`${ENDPOINT}/${id}`);
    }
};