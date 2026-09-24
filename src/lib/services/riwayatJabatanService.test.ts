import { describe, it, expect, vi, beforeEach } from 'vitest';
import { riwayatJabatanService } from './riwayatJabatanService';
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

describe('RiwayatJabatan Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET BY PEGAWAI ID
    // =========================================
    it('getByPegawaiID: harus memanggil apiClient.get dengan endpoint /pegawai/{id}/riwayat-jabatan/', async () => {
        const mockData = [
            {
                id: 1,
                pegawai_id: 10,
                jabatan_id: 5,
                jabatan_nama: 'Kepala Bagian',
                satuan_kerja_id: 3,
                satuan_kerja_nama: 'Bagian Umum',
                tmt_jabatan: '2020-01-15T00:00:00Z',
                nomor_sk: 'SK/001',
                is_active: true,
                created_at: '2020-01-15T00:00:00Z'
            }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await riwayatJabatanService.getByPegawaiID(10, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/10/riwayat-jabatan/',
            { customFetch: dummyFetch }
        );
        expect(result).toEqual(mockData);
    });

    it('getByPegawaiID: harus pakai customFetch=undefined jika tidak disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await riwayatJabatanService.getByPegawaiID(10);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/10/riwayat-jabatan/',
            { customFetch: undefined }
        );
    });

    it('getByPegawaiID: harus mengembalikan array kosong jika tidak ada riwayat', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        const result = await riwayatJabatanService.getByPegawaiID(10);

        expect(result).toEqual([]);
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getByPegawaiID: harus meneruskan error jika pegawai tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(riwayatJabatanService.getByPegawaiID(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/999/riwayat-jabatan/',
            { customFetch: undefined }
        );
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan endpoint /riwayat-jabatan/{id}', async () => {
        const mockData = {
            id: 99,
            pegawai_id: 10,
            jabatan_id: 5,
            jabatan_nama: 'Kepala Bagian',
            satuan_kerja_id: 3,
            satuan_kerja_nama: 'Bagian Umum',
            tmt_jabatan: '2020-01-15T00:00:00Z',
            nomor_sk: 'SK/001',
            is_active: true,
            created_at: '2020-01-15T00:00:00Z'
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await riwayatJabatanService.getById(99);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/riwayat-jabatan/99',
            { customFetch: undefined }
        );
        expect(result).toEqual(mockData);
    });

    it('getById: harus teruskan customFetch jika disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({ id: 5 } as any);

        const dummyFetch = vi.fn();
        await riwayatJabatanService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/riwayat-jabatan/5',
            { customFetch: dummyFetch }
        );
    });

    it('getById: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(riwayatJabatanService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith(
            '/riwayat-jabatan/999',
            { customFetch: undefined }
        );
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post dengan endpoint /pegawai/{id}/riwayat-jabatan/ + payload lengkap', async () => {
        const payload = {
            jabatan_id: 5,
            satuan_kerja_id: 3,
            tmt_jabatan: '2020-01-15',
            nomor_sk: 'SK/001',
            is_active: true
        };
        const mockResponse = {
            id: 1,
            pegawai_id: 10,
            jabatan_id: 5,
            jabatan_nama: 'Kepala Bagian',
            satuan_kerja_id: 3,
            satuan_kerja_nama: 'Bagian Umum',
            tmt_jabatan: '2020-01-15T00:00:00Z',
            nomor_sk: 'SK/001',
            is_active: true,
            created_at: '2020-01-15T00:00:00Z'
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await riwayatJabatanService.create(10, payload);

        // [Interaction] Payload tidak hilang
        expect(apiClient.post).toHaveBeenCalledWith(
            '/pegawai/10/riwayat-jabatan/',
            payload
        );
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (get/put/delete)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await riwayatJabatanService.create(10, {
            jabatan_id: 5,
            satuan_kerja_id: 3,
            tmt_jabatan: '2020-01-15',
            is_active: true
        });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error jika jabatan_id tidak ada (FK 23503)', async () => {
        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            riwayatJabatanService.create(10, {
                jabatan_id: 99999,
                satuan_kerja_id: 3,
                tmt_jabatan: '2020-01-15',
                is_active: false
            })
        ).rejects.toThrow('tidak valid');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error jika satuan_kerja_id tidak ada (FK 23503)', async () => {
        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            riwayatJabatanService.create(10, {
                jabatan_id: 5,
                satuan_kerja_id: 99999,
                tmt_jabatan: '2020-01-15',
                is_active: false
            })
        ).rejects.toThrow('tidak valid');
    });

    it('create: harus meneruskan error jika TMT format salah', async () => {
        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            riwayatJabatanService.create(10, {
                jabatan_id: 5,
                satuan_kerja_id: 3,
                tmt_jabatan: '15-01-2020',
                is_active: false
            })
        ).rejects.toThrow('tidak valid');
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put dengan endpoint /riwayat-jabatan/{id} + payload', async () => {
        const payload = {
            jabatan_id: 6,
            satuan_kerja_id: 4,
            tmt_jabatan: '2021-06-01',
            nomor_sk: 'SK/002',
            is_active: true
        };
        const mockResponse = {
            id: 3,
            pegawai_id: 10,
            jabatan_id: 6,
            jabatan_nama: 'Kepala Bidang',
            satuan_kerja_id: 4,
            satuan_kerja_nama: 'Bidang TI',
            tmt_jabatan: '2021-06-01T00:00:00Z',
            nomor_sk: 'SK/002',
            is_active: true,
            created_at: '2021-06-01T00:00:00Z'
        };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await riwayatJabatanService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith(
            '/riwayat-jabatan/3',
            payload
        );
        expect(result).toEqual(mockResponse);
    });

    it('update: harus TIDAK memanggil method lain (get/post/delete)', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce({ id: 3 } as any);

        await riwayatJabatanService.update(3, {
            jabatan_id: 6,
            satuan_kerja_id: 4,
            tmt_jabatan: '2021-06-01',
            is_active: true
        });

        expect(apiClient.put).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('update: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            riwayatJabatanService.update(9999, {
                jabatan_id: 6,
                satuan_kerja_id: 4,
                tmt_jabatan: '2021-06-01',
                is_active: true
            })
        ).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/riwayat-jabatan/9999', expect.any(Object));
    });

    it('update: harus meneruskan error Duplicate (Negative Path)', async () => {
        const mockError = new Error('Data sudah terdaftar');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            riwayatJabatanService.update(3, {
                jabatan_id: 6,
                satuan_kerja_id: 4,
                tmt_jabatan: '2021-06-01',
                is_active: true
            })
        ).rejects.toThrow('sudah terdaftar');

        expect(apiClient.put).toHaveBeenCalledWith('/riwayat-jabatan/3', expect.any(Object));
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint /riwayat-jabatan/{id}', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await riwayatJabatanService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/riwayat-jabatan/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus TIDAK memanggil method lain (get/post/put)', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await riwayatJabatanService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
    });

    it('delete: harus meneruskan error jika riwayat aktif tidak boleh dihapus', async () => {
        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(riwayatJabatanService.delete(5)).rejects.toThrow('tidak valid');

        expect(apiClient.delete).toHaveBeenCalledWith('/riwayat-jabatan/5');
    });

    it('delete: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(riwayatJabatanService.delete(9999)).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.delete).toHaveBeenCalledWith('/riwayat-jabatan/9999');
    });
});