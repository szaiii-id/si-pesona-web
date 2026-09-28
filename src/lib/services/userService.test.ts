import { describe, it, expect, vi, beforeEach } from 'vitest';
import { userService } from './userService';
import { apiClient } from '../api/client';
import type {
    CreateUserRequest,
    UpdateUserRequest,
    ResetPasswordRequest
} from '$lib/types/user';

// ==========================================
// MOCKING DEPENDENCIES
// ==========================================
vi.mock('../api/client', () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    }
}));

// ==========================================
// FIXTURE — Payload Dasar
// ==========================================
const baseCreatePayload: CreateUserRequest = {
    pegawai_id: 5,
    role: 'pegawai',
    password: 'rahasia123'
};

const baseUpdatePayload: UpdateUserRequest = {
    role: 'operator',
    is_active: true
};

const baseResetPayload: ResetPasswordRequest = {
    new_password: 'newpass123',
    must_change_password: true
};

describe('User Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL (Search + Filter + Pagination)
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan default params (Happy Path)', async () => {
        const mockData = {
            data: [
                { id: 1, nip: '111', nama: 'Budi', role: 'admin', is_active: true }
            ],
            pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await userService.getAll();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith(
            '/users?search=&page=1&limit=10',
            { customFetch: undefined }
        );
        expect(result).toEqual(mockData);
    });

    it('getAll: harus kirim query params lengkap (search + role + is_active)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        await userService.getAll('budi', 'admin', true, 2, 5);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('/users?');
        expect(calledUrl).toContain('search=budi');
        expect(calledUrl).toContain('role=admin');
        expect(calledUrl).toContain('is_active=true');
        expect(calledUrl).toContain('page=2');
        expect(calledUrl).toContain('limit=5');
    });

    it('getAll: harus TIDAK kirim role jika kosong', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        await userService.getAll('', '', null, 1, 10);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).not.toContain('role=');
        expect(calledUrl).not.toContain('is_active=');
    });

    it('getAll: harus kirim is_active=false jika false', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        await userService.getAll('', '', false, 1, 10);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('is_active=false');
    });

    it('getAll: harus URL-encode search yang mengandung spasi', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        await userService.getAll('Budi Santoso', '', null, 1, 10);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('search=Budi+Santoso');
    });

    it('getAll: harus teruskan customFetch (SSR)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        const dummyFetch = vi.fn();
        await userService.getAll('', '', null, 1, 10, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith(
            expect.stringContaining('/users?'),
            { customFetch: dummyFetch }
        );
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(userService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getByID: harus memanggil apiClient.get dengan ID di URL', async () => {
        const mockData = {
            id: 5, nip: '555', nama: 'Budi', role: 'pegawai', is_active: true
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await userService.getByID(5);

        expect(apiClient.get).toHaveBeenCalledWith('/users/5');
        expect(result).toEqual(mockData);
    });

    it('getByID: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(userService.getByID(9999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/users/9999');
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post dengan payload lengkap', async () => {
        const payload: CreateUserRequest = { ...baseCreatePayload };
        const mockResponse = { id: 1, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await userService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/users', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus kirim role "admin" jika diisi', async () => {
        const payload: CreateUserRequest = {
            ...baseCreatePayload,
            role: 'admin'
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await userService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/users', payload);
    });

    it('create: harus TIDAK memanggil method lain (get/put/patch/delete)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await userService.create(baseCreatePayload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error validasi (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: password minimal 8 karakter');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(userService.create(baseCreatePayload)).rejects.toThrow('Validasi gagal');
    });

    it('create: harus meneruskan error Duplicate (pegawai sudah punya user)', async () => {
        const mockError = new Error('Pegawai sudah memiliki akun aktif');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(userService.create(baseCreatePayload)).rejects.toThrow('sudah memiliki akun');
    });

    // =========================================
    // 4. UPDATE (role & status)
    // =========================================
    it('update: harus memanggil apiClient.patch dengan ID + payload', async () => {
        const payload: UpdateUserRequest = { ...baseUpdatePayload };
        const mockResponse = { id: 5, ...payload };

        vi.mocked(apiClient.patch).mockResolvedValueOnce(mockResponse);

        const result = await userService.update(5, payload);

        expect(apiClient.patch).toHaveBeenCalledWith('/users/5', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus kirim is_active=false (nonaktifkan user)', async () => {
        const payload: UpdateUserRequest = {
            role: 'pegawai',
            is_active: false
        };

        vi.mocked(apiClient.patch).mockResolvedValueOnce({ id: 5 } as any);

        await userService.update(5, payload);

        expect(apiClient.patch).toHaveBeenCalledWith('/users/5', payload);
    });

    it('update: harus TIDAK memanggil method lain (get/post/put/delete)', async () => {
        vi.mocked(apiClient.patch).mockResolvedValueOnce({ id: 5 } as any);

        await userService.update(5, baseUpdatePayload);

        expect(apiClient.patch).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('update: harus meneruskan error admin terakhir di-demote', async () => {
        const mockError = new Error('Tidak bisa mengubah role admin terakhir');
        vi.mocked(apiClient.patch).mockRejectedValueOnce(mockError);

        await expect(userService.update(1, baseUpdatePayload)).rejects.toThrow('admin terakhir');

        expect(apiClient.patch).toHaveBeenCalledWith('/users/1', baseUpdatePayload);
    });

    it('update: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.patch).mockRejectedValueOnce(mockError);

        await expect(userService.update(9999, baseUpdatePayload)).rejects.toThrow('Data tidak ditemukan');
    });

    // =========================================
    // 5. RESET PASSWORD
    // =========================================
    it('resetPassword: harus memanggil apiClient.post dengan endpoint /reset-password', async () => {
        const payload: ResetPasswordRequest = { ...baseResetPayload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(undefined as any);

        await userService.resetPassword(5, payload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith('/users/5/reset-password', payload);
    });

    it('resetPassword: harus kirim must_change_password=false', async () => {
        const payload: ResetPasswordRequest = {
            new_password: 'newpass123',
            must_change_password: false
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce(undefined as any);

        await userService.resetPassword(5, payload);

        expect(apiClient.post).toHaveBeenCalledWith('/users/5/reset-password', payload);
    });

    it('resetPassword: harus TIDAK memanggil method lain (get/put/patch/delete)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce(undefined as any);

        await userService.resetPassword(5, baseResetPayload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('resetPassword: harus meneruskan error self-reset (Forbidden)', async () => {
        const mockError = new Error('Tidak bisa reset password sendiri');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(userService.resetPassword(1, baseResetPayload)).rejects.toThrow('reset password sendiri');
    });

    it('resetPassword: harus meneruskan error Not Found', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(userService.resetPassword(9999, baseResetPayload)).rejects.toThrow('Data tidak ditemukan');
    });

    // =========================================
    // 6. DELETE (soft delete)
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await userService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/users/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus TIDAK memanggil method lain (get/post/put/patch)', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await userService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
    });

    it('delete: harus meneruskan error self-delete (Forbidden)', async () => {
        const mockError = new Error('Tidak bisa menghapus akun sendiri');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(userService.delete(1)).rejects.toThrow('akun sendiri');

        expect(apiClient.delete).toHaveBeenCalledWith('/users/1');
    });

    it('delete: harus meneruskan error admin terakhir', async () => {
        const mockError = new Error('Tidak bisa menghapus admin terakhir');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(userService.delete(1)).rejects.toThrow('admin terakhir');
    });

    it('delete: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(userService.delete(9999)).rejects.toThrow('Data tidak ditemukan');
    });

    // =========================================
    // 7. GET AVAILABLE PEGAWAI
    // =========================================
    it('getAvailablePegawai: harus memanggil apiClient.get dengan default params', async () => {
        const mockData = [
            { id: 5, nip: '555', nama: 'Budi' },
            { id: 6, nip: '666', nama: 'Ani' }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await userService.getAvailablePegawai();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith(
            '/users/available-pegawai?search=&limit=50'
        );
        expect(result).toEqual(mockData);
    });

    it('getAvailablePegawai: harus kirim search + limit custom', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await userService.getAvailablePegawai('budi', 20);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('search=budi');
        expect(calledUrl).toContain('limit=20');
    });

    it('getAvailablePegawai: harus handle response array kosong', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        const result = await userService.getAvailablePegawai();

        expect(result).toEqual([]);
        expect(result).toHaveLength(0);
    });

    it('getAvailablePegawai: harus TIDAK memanggil method lain (post/put/patch/delete)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await userService.getAvailablePegawai();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('getAvailablePegawai: harus meneruskan error Server 500', async () => {
        const mockError = new Error('Internal Server Error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(userService.getAvailablePegawai()).rejects.toThrow('Internal Server Error');
    });

    it('getAvailablePegawai: harus mengembalikan array dengan multiple entries (urutan terjaga)', async () => {
        const mockData = [
            { id: 5, nip: '555', nama: 'Budi' },
            { id: 6, nip: '666', nama: 'Ani' },
            { id: 7, nip: '777', nama: 'Cici' }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await userService.getAvailablePegawai();

        expect(result).toHaveLength(3);
        expect(result[0].id).toBe(5);
        expect(result[1].id).toBe(6);
        expect(result[2].id).toBe(7);
    });
});