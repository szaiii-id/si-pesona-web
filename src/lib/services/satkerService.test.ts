import { describe, it, expect, vi, beforeEach } from 'vitest';
import { satkerService } from './satkerService';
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

describe('Satker Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint /satker dan customFetch (Happy Path)', async () => {
        const mockData = [
            {
                id: 1,
                nama_satuan_kerja: 'Bidang A',
                alias: null,
                parent_id: null,
                parent_nama: null,
                parent_alias: null,
                child_count: 0,
                pegawai_count: 0,
                created_at: '2026-01-01T00:00:00Z',
                updated_at: '2026-01-01T00:00:00Z',
            },
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await satkerService.getAll(dummyFetch);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/satker', { customFetch: dummyFetch });
        expect(result).toEqual(mockData);
    });

    it('getAll: harus mengembalikan data dengan alias & parent info', async () => {
        const mockData = [
            {
                id: 1,
                nama_satuan_kerja: 'Dinas Pariwisata',
                alias: 'Dispar',
                parent_id: null,
                parent_nama: null,
                parent_alias: null,
                child_count: 3,
                pegawai_count: 1,
                created_at: '2026-01-01T00:00:00Z',
                updated_at: '2026-01-01T00:00:00Z',
            },
            {
                id: 2,
                nama_satuan_kerja: 'Sekretariat',
                alias: 'Sekret',
                parent_id: 1,
                parent_nama: 'Dinas Pariwisata',
                parent_alias: 'Dispar',
                child_count: 2,
                pegawai_count: 5,
                created_at: '2026-01-01T00:00:00Z',
                updated_at: '2026-01-01T00:00:00Z',
            },
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await satkerService.getAll();

        expect(result).toEqual(mockData);
        expect(result[0].alias).toBe('Dispar');
        expect(result[0].child_count).toBe(3);
        expect(result[1].parent_id).toBe(1);
        expect(result[1].parent_nama).toBe('Dinas Pariwisata');
    });

    it('getAll: harus handle alias null (tanpa alias)', async () => {
        const mockData = [
            {
                id: 1,
                nama_satuan_kerja: 'Dinas Kesehatan',
                alias: null,
                parent_id: null,
                parent_nama: null,
                parent_alias: null,
                child_count: 0,
                pegawai_count: 0,
                created_at: '2026-01-01T00:00:00Z',
                updated_at: '2026-01-01T00:00:00Z',
            },
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await satkerService.getAll();

        expect(result[0].alias).toBeNull();
    });

    it('getAll: harus tetap bekerja tanpa customFetch (SSR fallback)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await satkerService.getAll();

        expect(apiClient.get).toHaveBeenCalledWith('/satker', { customFetch: undefined });
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(satkerService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 2. GET TREE (BARU)
    // =========================================
    it('getTree: harus memanggil apiClient.get dengan endpoint /satker/tree', async () => {
        const mockData = [
            {
                id: 1,
                nama_satuan_kerja: 'Dinas Pariwisata',
                alias: 'Dispar',
                parent_id: null,
                child_count: 1,
                pegawai_count: 1,
                children: [
                    {
                        id: 2,
                        nama_satuan_kerja: 'Sekretariat',
                        alias: 'Sekret',
                        parent_id: 1,
                        child_count: 0,
                        pegawai_count: 5,
                        children: [],
                    },
                ],
            },
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await satkerService.getTree(dummyFetch);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/satker/tree', { customFetch: dummyFetch });
        expect(result).toEqual(mockData);
        expect(result[0].children).toHaveLength(1);
        expect(result[0].children[0].id).toBe(2);
    });

    it('getTree: harus handle tree kosong (belum ada data)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        const result = await satkerService.getTree();

        expect(result).toEqual([]);
        expect(result).toHaveLength(0);
    });

    it('getTree: harus handle multiple root (parent_id null)', async () => {
        const mockData = [
            {
                id: 1,
                nama_satuan_kerja: 'Root A',
                alias: null,
                parent_id: null,
                child_count: 0,
                pegawai_count: 0,
                children: [],
            },
            {
                id: 2,
                nama_satuan_kerja: 'Root B',
                alias: null,
                parent_id: null,
                child_count: 0,
                pegawai_count: 0,
                children: [],
            },
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await satkerService.getTree();

        expect(result).toHaveLength(2);
        expect(result[0].parent_id).toBeNull();
        expect(result[1].parent_id).toBeNull();
    });

    it('getTree: harus tetap bekerja tanpa customFetch', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await satkerService.getTree();

        expect(apiClient.get).toHaveBeenCalledWith('/satker/tree', { customFetch: undefined });
    });

    it('getTree: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(satkerService.getTree()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 3. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID di URL', async () => {
        const mockData = {
            id: 99,
            nama_satuan_kerja: 'Bidang Z',
            alias: null,
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await satkerService.getById(99);

        expect(apiClient.get).toHaveBeenCalledWith('/satker/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus mengembalikan data dengan alias & parent', async () => {
        const mockData = {
            id: 5,
            nama_satuan_kerja: 'Dinas Pariwisata',
            alias: 'Dispar',
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 3,
            pegawai_count: 1,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await satkerService.getById(5);

        expect(result.alias).toBe('Dispar');
        expect(result.child_count).toBe(3);
    });

    it('getById: harus teruskan customFetch jika disisipkan', async () => {
        const mockData = {
            id: 5,
            nama_satuan_kerja: 'Bidang X',
            alias: null,
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        await satkerService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/satker/5', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error jika data tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(satkerService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/satker/999', { customFetch: undefined });
    });

    // =========================================
    // 4. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post dengan payload body (root)', async () => {
        const payload = { nama_satuan_kerja: 'Bidang Baru' };
        const mockResponse = {
            id: 2,
            nama_satuan_kerja: 'Bidang Baru',
            alias: null,
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/satker', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus mengirim alias jika diisi', async () => {
        const payload = {
            nama_satuan_kerja: 'Sub Bagian Umum dan Kepegawaian',
            alias: 'Unpeg',
        };
        const mockResponse = {
            id: 3,
            nama_satuan_kerja: 'Sub Bagian Umum dan Kepegawaian',
            alias: 'Unpeg',
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/satker', payload);
        expect(result.alias).toBe('Unpeg');
    });

    it('create: harus mengirim parent_id jika diisi (child)', async () => {
        const payload = {
            nama_satuan_kerja: 'Sekretariat',
            alias: 'Sekret',
            parent_id: 1,
        };
        const mockResponse = {
            id: 3,
            nama_satuan_kerja: 'Sekretariat',
            alias: 'Sekret',
            parent_id: 1,
            parent_nama: 'Dinas Pariwisata',
            parent_alias: 'Dispar',
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/satker', payload);
        expect(result.parent_id).toBe(1);
        expect(result.parent_nama).toBe('Dinas Pariwisata');
    });

    it('create: harus TIDAK memanggil method lain (put/delete/get)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await satkerService.create({ nama_satuan_kerja: 'Bidang' });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error validasi (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: nama tidak boleh kosong');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            satkerService.create({ nama_satuan_kerja: '' })
        ).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 5. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put dengan ID + payload body', async () => {
        const payload = { nama_satuan_kerja: 'Bidang Update' };
        const mockResponse = {
            id: 3,
            nama_satuan_kerja: 'Bidang Update',
            alias: null,
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/satker/3', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus mengirim alias baru', async () => {
        const payload = {
            nama_satuan_kerja: 'Dinas Pariwisata',
            alias: 'Dispar-Baru',
        };
        const mockResponse = {
            id: 5,
            nama_satuan_kerja: 'Dinas Pariwisata',
            alias: 'Dispar-Baru',
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.update(5, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/satker/5', payload);
        expect(result.alias).toBe('Dispar-Baru');
    });

    it('update: harus kirim parent_id baru (pindah hierarki)', async () => {
        const payload = {
            nama_satuan_kerja: 'Seksi Promosi',
            parent_id: 5,
        };
        const mockResponse = {
            id: 6,
            nama_satuan_kerja: 'Seksi Promosi',
            alias: null,
            parent_id: 5,
            parent_nama: 'Bidang Pemasaran',
            parent_alias: 'Bid. Pemasaran',
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.update(6, payload);

        expect(result.parent_id).toBe(5);
        expect(result.parent_nama).toBe('Bidang Pemasaran');
    });

    it('update: harus kirim parent_id null (jadikan root)', async () => {
        const payload = {
            nama_satuan_kerja: 'Seksi Promosi',
            parent_id: null,
        };
        const mockResponse = {
            id: 6,
            nama_satuan_kerja: 'Seksi Promosi',
            alias: null,
            parent_id: null,
            parent_nama: null,
            parent_alias: null,
            child_count: 0,
            pegawai_count: 0,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
        };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.update(6, payload);

        expect(result.parent_id).toBeNull();
    });

    it('update: harus TIDAK memanggil method lain (post/delete/get)', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce({ id: 1 } as any);

        await satkerService.update(1, { nama_satuan_kerja: 'Test' });

        expect(apiClient.put).toHaveBeenCalledTimes(1);
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('update: harus meneruskan error Duplicate (Negative Path)', async () => {
        const mockError = new Error('Nama satuan kerja sudah dipakai');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            satkerService.update(3, { nama_satuan_kerja: 'Duplikat' })
        ).rejects.toThrow('sudah dipakai');

        expect(apiClient.put).toHaveBeenCalledWith('/satker/3', { nama_satuan_kerja: 'Duplikat' });
    });

    it('update: harus meneruskan error circular reference', async () => {
        const mockError = new Error('Tidak bisa set parent ke descendant');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            satkerService.update(1, { nama_satuan_kerja: 'Dinas', parent_id: 2 })
        ).rejects.toThrow('descendant');
    });

    // =========================================
    // 6. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await satkerService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/satker/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await satkerService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
    });

    it('delete: harus meneruskan error "masih punya child"', async () => {
        const mockError = new Error('Masih punya 3 sub-satuan kerja');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(satkerService.delete(5)).rejects.toThrow('sub-satuan kerja');
        expect(apiClient.delete).toHaveBeenCalledWith('/satker/5');
    });

    it('delete: harus meneruskan error "masih punya pegawai"', async () => {
        const mockError = new Error('Masih ada 5 pegawai');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(satkerService.delete(5)).rejects.toThrow('5 pegawai');
    });

    it('delete: harus meneruskan error Not Found', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(satkerService.delete(9999)).rejects.toThrow('Data tidak ditemukan');
    });
});