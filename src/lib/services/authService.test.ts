import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { authService } from './authService';
import { apiClient } from '../api/client';
import { tokenStore } from '../api/tokenStore';

vi.mock('../api/client', () => ({
	apiClient: {
		get: vi.fn(),
		post: vi.fn(),
		put: vi.fn(),
		delete: vi.fn(),
		download: vi.fn(),
		upload: vi.fn()
	}
}));

const dummyUser = {
	id: 1,
	pegawai_id: 1,
	nip: 'admin',
	nama: 'Admin',
	role: 'admin',
	is_active: true,
	must_change_password: false
};

const dummyTokens = {
	access_token: 'access-1',
	refresh_token: 'refresh-1',
	token_type: 'Bearer',
	expires_in: 900
};

describe('Auth Service Unit Tests', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		tokenStore._resetForTest();
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
		tokenStore._resetForTest();
	});

	it('login: memanggil endpoint publik dan menyimpan token di store', async () => {
		const payload = { nip: 'admin', password: 'admin12345' };
		vi.mocked(apiClient.post).mockResolvedValueOnce({ ...dummyTokens, user: dummyUser });

		const result = await authService.login(payload);

		expect(apiClient.post).toHaveBeenCalledWith('/auth/login', payload, {
			skipAuth: true,
			skipRefresh: true
		});
		expect(result.user).toEqual(dummyUser);
		expect(tokenStore.getAccessToken()).toBe('access-1');
		expect(tokenStore.getRefreshToken()).toBe('refresh-1');
	});

	it('login: meneruskan error dari backend', async () => {
		vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('kredensial salah'));
		await expect(authService.login({ nip: 'x', password: 'salah' })).rejects.toThrow(
			'kredensial salah'
		);
		expect(tokenStore.getAccessToken()).toBeNull();
	});

	it('logout: mengirim refresh token lalu menghapus sesi', async () => {
		tokenStore.setTokens('access-1', 'refresh-1');
		vi.mocked(apiClient.post).mockResolvedValueOnce(undefined);

		await authService.logout();

		expect(apiClient.post).toHaveBeenCalledWith(
			'/auth/logout',
			{ refresh_token: 'refresh-1' },
			{ skipAuth: true, skipRefresh: true }
		);
		expect(tokenStore.getAccessToken()).toBeNull();
		expect(tokenStore.getRefreshToken()).toBeNull();
	});

	it('logout: tetap menghapus sesi walau request gagal', async () => {
		tokenStore.setTokens('access-1', 'refresh-1');
		vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('network'));
		await expect(authService.logout()).rejects.toThrow('network');
		expect(tokenStore.getRefreshToken()).toBeNull();
	});

	it('refresh: memutar token dan menyimpan pasangan baru', async () => {
		tokenStore.setTokens('access-old', 'refresh-old');
		vi.mocked(apiClient.post).mockResolvedValueOnce({
			access_token: 'access-new',
			refresh_token: 'refresh-new',
			token_type: 'Bearer',
			expires_in: 900
		});

		const ok = await authService.refresh();

		expect(ok).toBe(true);
		expect(apiClient.post).toHaveBeenCalledWith(
			'/auth/refresh',
			{ refresh_token: 'refresh-old' },
			{ skipAuth: true, skipRefresh: true }
		);
		expect(tokenStore.getAccessToken()).toBe('access-new');
		expect(tokenStore.getRefreshToken()).toBe('refresh-new');
	});

	it('refresh: gagal menghapus sesi', async () => {
		tokenStore.setTokens('access-old', 'refresh-old');
		vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('invalid'));
		expect(await authService.refresh()).toBe(false);
		expect(tokenStore.getRefreshToken()).toBeNull();
	});

	it('restore: refresh lalu mengambil user', async () => {
		tokenStore.setTokens('access-old', 'refresh-old');
		vi.mocked(apiClient.post).mockResolvedValueOnce({
			access_token: 'access-new',
			refresh_token: 'refresh-new',
			token_type: 'Bearer',
			expires_in: 900
		});
		vi.mocked(apiClient.get).mockResolvedValueOnce(dummyUser);

		const user = await authService.restore();
		expect(user).toEqual(dummyUser);
	});

	it('restore: null jika tidak ada refresh token', async () => {
		expect(await authService.restore()).toBeNull();
		expect(apiClient.post).not.toHaveBeenCalled();
	});

	it('me: memanggil /auth/me dengan customFetch', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce(dummyUser);
		const dummyFetch = vi.fn();
		const result = await authService.me(dummyFetch);
		expect(apiClient.get).toHaveBeenCalledWith('/auth/me', { customFetch: dummyFetch });
		expect(result).toEqual(dummyUser);
	});

	it('changePassword: memanggil endpoint lalu menghapus sesi', async () => {
		tokenStore.setTokens('access-1', 'refresh-1');
		vi.mocked(apiClient.post).mockResolvedValueOnce(undefined);
		await authService.changePassword({ old_password: 'rahasia123', new_password: 'rahasia456' });
		expect(apiClient.post).toHaveBeenCalledWith('/auth/change-password', {
			old_password: 'rahasia123',
			new_password: 'rahasia456'
		});
		expect(tokenStore.getRefreshToken()).toBeNull();
	});

	it('getAll: menyisipkan query param dengan benar', async () => {
		vi.mocked(apiClient.get).mockResolvedValueOnce({
			data: [],
			pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
		});
		await authService.getAll('admin user');
		expect(apiClient.get).toHaveBeenCalledWith('/auth/users?search=admin+user&page=1&limit=10', {
			customFetch: undefined
		});
	});
});
