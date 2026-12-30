import { apiClient } from '$lib/api/client';
import { tokenStore } from '$lib/api/tokenStore';
import type {
	LoginRequest,
	LoginResponse,
	TokenResponse,
	ChangePasswordRequest,
	User,
	UserListResponse
} from '$lib/types/auth';

const ENDPOINT = '/auth';

export const authService = {
	login: async (data: LoginRequest): Promise<LoginResponse> => {
		const response = await apiClient.post<LoginResponse>(`${ENDPOINT}/login`, data, {
			skipAuth: true,
			skipRefresh: true
		});
		tokenStore.setTokens(response.access_token, response.refresh_token);
		return response;
	},

	logout: async (): Promise<void> => {
		const refreshToken = tokenStore.getRefreshToken();
		try {
			await apiClient.post<void>(
				`${ENDPOINT}/logout`,
				refreshToken ? { refresh_token: refreshToken } : undefined,
				{ skipAuth: true, skipRefresh: true }
			);
		} finally {
			tokenStore.clear();
		}
	},

	refresh: async (): Promise<boolean> => {
		const refreshToken = tokenStore.getRefreshToken();
		if (!refreshToken) return false;
		try {
			const tokens = await apiClient.post<TokenResponse>(
				`${ENDPOINT}/refresh`,
				{ refresh_token: refreshToken },
				{ skipAuth: true, skipRefresh: true }
			);
			tokenStore.setTokens(tokens.access_token, tokens.refresh_token);
			return true;
		} catch {
			tokenStore.clear();
			return false;
		}
	},

	/** Restore sesi saat halaman dimuat ulang menggunakan refresh token. */
	restore: async (): Promise<User | null> => {
		if (!tokenStore.getRefreshToken()) return null;
		const ok = await authService.refresh();
		if (!ok) return null;
		try {
			return await authService.me();
		} catch {
			tokenStore.clear();
			return null;
		}
	},

	me: async (customFetch?: typeof fetch): Promise<User> => {
		return apiClient.get<User>(`${ENDPOINT}/me`, { customFetch });
	},

	changePassword: async (data: ChangePasswordRequest): Promise<void> => {
		await apiClient.post<void>(`${ENDPOINT}/change-password`, data);
		// Backend mencabut semua token; user perlu login ulang.
		tokenStore.clear();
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
		return apiClient.get<UserListResponse>(`${ENDPOINT}/users?${params.toString()}`, {
			customFetch
		});
	}
};
