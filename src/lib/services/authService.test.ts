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
    it('login: harus memanggil apiClient.post dengan endpoint /auth/login dan payload', async () => {
        const payload = { nip: 'admin', password: 'admin12345' };
        const mockResponse = {
            token: 'eyJhbGci...',
            user: { id: 1, nip: 'admin', role: 'admin', is_active: true }
        };
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await authService.login(payload);

        // [Interaction] Pastikan endpoint & payload benar
        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith('/auth/login', payload);

        // [Happy Path] Pastikan response diteruskan ke pemanggil
        expect(result).toEqual(mockResponse);
    });

    it('login: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({
            token: 'x',
            user: { id: 1, nip: 'admin', role: 'admin', is_active: true }
        });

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
        vi.mocked(apiClient.post).mockResolvedValueOnce({} as any);

        await authService.login(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/auth/login', {
            nip: '199001012015011001',
            password: 'rahasia123'
        });
    });

    // =========================================
    // 2. REGISTER
    // =========================================
    it('register: harus memanggil apiClient.post dengan endpoint /auth/register', async () => {
        const payload = { nip: 'user1', password: 'user12345', role: 'pegawai' };
        const mockResponse = {
            id: 1,
            nip: 'user1',
            role: 'pegawai',
            is_active: true
        };
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await authService.register(payload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith('/auth/register', payload);
        expect(result).toEqual(mockResponse);
    });

    it('register: harus bekerja tanpa field role (optional)', async () => {
        const payload = { nip: 'user2', password: 'user12345' };
        vi.mocked(apiClient.post).mockResolvedValueOnce({
            id: 2, nip: 'user2', role: 'pegawai', is_active: true
        });

        await authService.register(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/auth/register', payload);
    });

    it('register: harus meneruskan error duplicate (Negative Path)', async () => {
        const mockError = new Error('data sudah terdaftar, silakan gunakan nama lain');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            authService.register({ nip: 'admin', password: 'admin12345' })
        ).rejects.toThrow('sudah terdaftar');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('register: harus meneruskan error validasi (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            authService.register({ nip: 'ab', password: '123' })
        ).rejects.toThrow('Validasi gagal');
    });

    // =========================================
    // 3. GET ALL — Search + Pagination
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan default parameter', async () => {
        const mockResponse = {
            data: [
                { id: 1, nip: 'admin', role: 'admin', is_active: true }
            ],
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