import { apiClient } from '$lib/api/client';
import type {
    User,
    UserListResponse,
    AvailablePegawai,
    CreateUserRequest,
    UpdateUserRequest,
    ResetPasswordRequest,
    UserRole
} from '$lib/types/user';

const ENDPOINT = '/users';

export const userService = {
    // ==========================================
    // LIST USER + FILTER
    // ==========================================
    getAll: async (
        search: string = '',
        role: UserRole | '' = '',
        isActive: boolean | null = null,
        page: number = 1,
        limit: number = 10,
        customFetch?: typeof fetch
    ): Promise<UserListResponse> => {
        const params = new URLSearchParams({
            search,
            page: String(page),
            limit: String(limit)
        });

        if (role) params.set('role', role);
        if (isActive !== null) params.set('is_active', String(isActive));

        return apiClient.get<UserListResponse>(
            `${ENDPOINT}?${params.toString()}`,
            { customFetch }
        );
    },

    // ==========================================
    // DETAIL USER
    // ==========================================
    getByID: async (id: number): Promise<User> => {
        return apiClient.get<User>(`${ENDPOINT}/${id}`);
    },

    // ==========================================
    // CREATE USER (untuk pegawai existing)
    // ==========================================
    create: async (data: CreateUserRequest): Promise<User> => {
        return apiClient.post<User>(ENDPOINT, data);
    },

    // ==========================================
    // UPDATE ROLE & STATUS
    // ==========================================
    update: async (id: number, data: UpdateUserRequest): Promise<User> => {
        return apiClient.patch<User>(`${ENDPOINT}/${id}`, data);
    },

    // ==========================================
    // RESET PASSWORD
    // ==========================================
    resetPassword: async (id: number, data: ResetPasswordRequest): Promise<void> => {
        return apiClient.post<void>(`${ENDPOINT}/${id}/reset-password`, data);
    },

    // ==========================================
    // DELETE (soft delete)
    // ==========================================
    delete: async (id: number): Promise<void> => {
        return apiClient.delete<void>(`${ENDPOINT}/${id}`);
    },

    // ==========================================
    // PEGAWAI YANG BELUM PUNYA USER
    // ==========================================
    getAvailablePegawai: async (
        search: string = '',
        limit: number = 50
    ): Promise<AvailablePegawai[]> => {
        const params = new URLSearchParams({
            search,
            limit: String(limit)
        });
        return apiClient.get<AvailablePegawai[]>(
            `${ENDPOINT}/available-pegawai?${params.toString()}`
        );
    }
};