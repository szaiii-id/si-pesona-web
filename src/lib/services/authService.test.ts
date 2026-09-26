import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { authService } from './authService';
import { apiClient } from '../api/client';

// ==========================================
// MOCKING DEPENDENCIES
// ==========================================
vi.mock('../api/client', () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    }
}));

// ==========================================
// FIXTURE — User Response
// ==========================================
const dummyUser = {
    id: 1,
    pegawai_id: 1,
    nip: 'admin',
    nama: 'Admin',
    role: 'admin' as const,
    is_active: true,
    must_change_password: false
};

describe('Auth Service Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Silence console.error (kalau client.ts log error)
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // =========================================
    // 1. LOGIN
    // =========================================
    // LoginResponse baru: HANYA `user` — token di cookie httpOnly (BE set via Set-Cookie).
    // =========================================
    it('login: harus memanggil apiClient.post dengan endpoint /auth/login dan payload', async () => {
        const payload = { nip: 'admin', password: 'admin12345' };
        const mockResponse = { user: dummyUser };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await authService.login(payload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith('/auth/login', payload);
        expect(result).toEqual(mockResponse);
    });

    it('login: response TIDAK mengandung token (token di cookie httpOnly)', async () => {
        const payload = { nip: 'admin', password: 'admin12345' };
        vi.mocked(apiClient.post).mockResolvedValueOnce({ user: dummyUser });

        const result = await authService.login(payload);

        // Response hanya punya `user`, bukan `token`
        expect(result).toHaveProperty('user');
        expect(result).not.toHaveProperty('token');
    });

    it('login: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ user: dummyUser });

        await authService.login({ nip: 'admin', password: 'admin12345' });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('login: harus meneruskan error 401 dari backend (Negative Path)', async () => {
        const mockError = new Error('anda tidak memiliki akses, silakan login kembali');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            authService.login({ nip: 'admin', password: 'salah' })
        ).rejects.toThrow('anda tidak memiliki akses');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('login: harus meneruskan error network (Negative Path)', async () => {
        const mockError = new Error('Failed to fetch');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            authService.login({ nip: 'admin', password: 'admin12345' })
        ).rejects.toThrow('Failed to fetch');
    });

    it('login: harus mengirim payload lengkap (nip + password)', async () => {
        const payload = { nip: '199001012015011001', password: 'rahasia123' };
        vi.mocked(apiClient.post).mockResolvedValueOnce({ user: dummyUser });

        await authService.login(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/auth/login', {
            nip: '199001012015011001',
            password: 'rahasia123'
        });
    });

    // =========================================
    // 2. LOGOUT
    // =========================================
    it('logout: harus memanggil apiClient.post dengan endpoint /auth/logout', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce(undefined);

        await authService.logout();

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith('/auth/logout');
    });

    it('logout: harus meneruskan error dari backend (Negative Path)', async () => {
        const mockError = new Error('Sesi sudah berakhir');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(authService.logout()).rejects.toThrow('Sesi sudah berakhir');
    });

    // =========================================
    // 3. ME
    // =========================================
    it('me: harus memanggil apiClient.get dengan endpoint /auth/me', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce(dummyUser);

        const result = await authService.me();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/auth/me', {
            customFetch: undefined
        });
        expect(result).toEqual(dummyUser);
    });

    it('me: harus meneruskan customFetch ke apiClient', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce(dummyUser);

        const dummyFetch = vi.fn();
        await authService.me(dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/auth/me', {
            customFetch: dummyFetch
        });
    });

    it('me: harus meneruskan error 401 (Negative Path)', async () => {
        const mockError = new Error('Sesi berakhir, silakan login ulang');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(authService.me()).rejects.toThrow('Sesi berakhir');
    });

    // =========================================
    // 4. CHANGE PASSWORD
    // =========================================
    it('changePassword: harus memanggil apiClient.post dengan endpoint /auth/change-password', async () => {
        const payload = {
            old_password: 'rahasia123',
            new_password: 'rahasia456'
        };
        vi.mocked(apiClient.post).mockResolvedValueOnce(undefined);

        await authService.changePassword(payload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith(
            '/auth/change-password',
            payload
        );
    });

    it('changePassword: harus meneruskan error validasi (Negative Path)', async () => {
        const mockError = new Error('Password lama tidak sesuai');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            authService.changePassword({
                old_password: 'salah',
                new_password: 'rahasia456'
            })
        ).rejects.toThrow('Password lama tidak sesuai');
    });

    // =========================================
    // 5. GET ALL — Search + Pagination
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan default parameter', async () => {
        const mockResponse = {
            data: [dummyUser],
            pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockResponse);

        const result = await authService.getAll();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        // Default: search='', page=1, limit=10
        expect(apiClient.get).toHaveBeenCalledWith(
            '/auth/users?search=&page=1&limit=10',
            { customFetch: undefined }
        );
        expect(result).toEqual(mockResponse);
    });

    it('getAll: harus menyisipkan query param search dengan benar', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [], pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        await authService.getAll('admin');

        const [url] = vi.mocked(apiClient.get).mock.calls[0];
        expect(url).toContain('search=admin');
        expect(url).toContain('page=1');
        expect(url).toContain('limit=10');
    });

    it('getAll: harus URL-encode search dengan spasi / karakter khusus', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [], pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        await authService.getAll('admin user');

        const [url] = vi.mocked(apiClient.get).mock.calls[0];
        // URLSearchParams akan encode "admin user" jadi "admin+user"
        expect(url).toContain('search=admin+user');
    });

    it('getAll: harus menyisipkan page dan limit custom', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [], pagination: { page: 2, limit: 5, total: 12, total_pages: 3 }
        });

        await authService.getAll('', 2, 5);

        const [url] = vi.mocked(apiClient.get).mock.calls[0];
        expect(url).toContain('page=2');
        expect(url).toContain('limit=5');
    });

    it('getAll: harus meneruskan customFetch ke apiClient', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [], pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        const dummyFetch = vi.fn();
        await authService.getAll('', 1, 10, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith(
            expect.any(String),
            { customFetch: dummyFetch }
        );
    });

    it('getAll: harus meneruskan error dari backend (Negative Path)', async () => {
        const mockError = new Error('Internal Server Error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(authService.getAll()).rejects.toThrow('Internal Server Error');

        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getAll: harus bekerja dengan response kosong', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        const result = await authService.getAll();

        expect(result.data).toEqual([]);
        expect(result.pagination.total).toBe(0);
    });
});