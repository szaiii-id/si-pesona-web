import { apiClient } from '$lib/api/client';
import type {
    Satker,
    SatkerTree,
    CreateSatkerRequest,
    UpdateSatkerRequest
} from '$lib/types/satker';

const ENDPOINT = '/satker';

export const satkerService = {
    // ==========================================
    // GET ALL (flat)
    // ==========================================
    getAll: async (customFetch?: typeof fetch): Promise<Satker[]> => {
        return apiClient.get<Satker[]>(ENDPOINT, { customFetch });
    },

    // ==========================================
    // GET TREE (hierarki)
    // ==========================================
    getTree: async (customFetch?: typeof fetch): Promise<SatkerTree[]> => {
        return apiClient.get<SatkerTree[]>(`${ENDPOINT}/tree`, { customFetch });
    },

    // ==========================================
    // GET BY ID
    // ==========================================
    getById: async (id: number, customFetch?: typeof fetch): Promise<Satker> => {
        return apiClient.get<Satker>(`${ENDPOINT}/${id}`, { customFetch });
    },

    // ==========================================
    // CREATE
    // ==========================================
    create: async (data: CreateSatkerRequest): Promise<Satker> => {
        return apiClient.post<Satker>(ENDPOINT, data);
    },

    // ==========================================
    // UPDATE
    // ==========================================
    update: async (id: number, data: UpdateSatkerRequest): Promise<Satker> => {
        return apiClient.put<Satker>(`${ENDPOINT}/${id}`, data);
    },

    // ==========================================
    // DELETE (soft delete)
    // ==========================================
    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    }
};