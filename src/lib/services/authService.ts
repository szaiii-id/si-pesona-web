import { apiClient } from '$lib/api/client';
import type {
    LoginRequest,
    LoginResponse,
    ChangePasswordRequest,
    User,
    UserListResponse
} from '$lib/types/auth';

const ENDPOINT = '/auth';

export const authService = {
    login: async (data: LoginRequest): Promise<LoginResponse> => {
        return apiClient.post<LoginResponse>(`${ENDPOINT}/login`, data);
    },

    logout: async (): Promise<void> => {
        return apiClient.post<void>(`${ENDPOINT}/logout`);
    },

    me: async (customFetch?: typeof fetch): Promise<User> => {
        return apiClient.get<User>(`${ENDPOINT}/me`, { customFetch });
    },

    changePassword: async (data: ChangePasswordRequest): Promise<void> => {
        return apiClient.post<void>(`${ENDPOINT}/change-password`, data);
    },

    getAll: async (
        search: string = '',
        page: number = 1,
        limit: number = 10,
        customFetch?: typeof fetch
    ): Promise<UserListResponse> => {
        const params = new URLSearchParams({
            search,
            page: String(page),
            limit: String(limit)
        });
        return apiClient.get<UserListResponse>(
            `${ENDPOINT}/users?${params.toString()}`,
            { customFetch }
        );
    }
};