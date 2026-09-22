import { apiClient } from '../api/client';
import type { StatusPegawai, CreateStatusPegawaiRequest, UpdateStatusPegawaiRequest } from '../types/status_pegawai';

const ENDPOINT = '/status-pegawai';

export const statusPegawaiService = {
    getAll: async (customFetch?: typeof fetch): Promise<StatusPegawai[]> => {
        return apiClient.get(ENDPOINT, { customFetch });
    },

    getById: async (id: number, customFetch?: typeof fetch): Promise<StatusPegawai> => {
        return apiClient.get(`${ENDPOINT}/${id}`, { customFetch });
    },

    create: async (data: CreateStatusPegawaiRequest): Promise<StatusPegawai> => {
        return apiClient.post(ENDPOINT, data);
    },

    update: async (id: number, data: UpdateStatusPegawaiRequest): Promise<StatusPegawai> => {
        return apiClient.put(`${ENDPOINT}/${id}`, data);
    },

    delete: async (id: number): Promise<StatusPegawai> => {
        return apiClient.delete(`${ENDPOINT}/${id}`);
    }
};