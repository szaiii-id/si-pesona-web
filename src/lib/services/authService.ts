import { apiClient } from '../api/client';
import type {
    User,
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    UserListResponse
} from '../types/auth';

const ENDPOINT = '/auth';

export const authService = {
    /**
     * Login dengan NIP + password.
     * Return: token JWT + data user.
     */
    login: async (data: LoginRequest): Promise<LoginResponse> => {
        return apiClient.post(`${ENDPOINT}/login`, data);
    },

    /**
     * Register user baru.
     * Return: data user yang baru dibuat.
     */
    register: async (data: RegisterRequest): Promise<User> => {
        return apiClient.post(`${ENDPOINT}/register`, data);
    },

    /**
     * Ambil daftar user (search + pagination).
     * @param search - keyword pencarian (NIP atau role)
     * @param page   - nomor halaman (default 1)
     * @param limit  - jumlah per halaman (default 10)
     * @param customFetch - fetch dari SvelteKit load (opsional)
     */
    getAll: async (
        search: string = '',
        page: number = 1,
        limit: number = 10,
        customFetch?: typeof fetch
    ): Promise<UserListResponse> => {
        const params = new URLSearchParams({
            search,
            page: page.toString(),
            limit: limit.toString()
        });
        return apiClient.get(`${ENDPOINT}/users?${params.toString()}`, { customFetch });
    }
};