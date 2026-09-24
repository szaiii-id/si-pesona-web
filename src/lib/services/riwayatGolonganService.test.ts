import { describe, it, expect, vi, beforeEach } from 'vitest';
import { riwayatGolonganService } from './riwayatGolonganService';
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

describe('RiwayatGolongan Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET BY PEGAWAI ID
    // =========================================
    it('getByPegawaiID: harus memanggil apiClient.get dengan endpoint /pegawai/{id}/riwayat-golongan/', async () => {
        const mockData = [
            {
                id: 1,
                pegawai_id: 10,
                golongan_id: 5,
                golongan_kategori: 'PNS',
                golongan_kode_ruang: 'III/a',
                golongan_pangkat: 'Penata Muda',
                tmt_golongan: '2020-01-15T00:00:00Z',
                nomor_sk: 'SK/001',
                is_active: true,
                created_at: '2020-01-15T00:00:00Z'
            }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await riwayatGolonganService.getByPegawaiID(10, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/10/riwayat-golongan/',
            { customFetch: dummyFetch }
        );
        expect(result).toEqual(mockData);
    });

    it('getByPegawaiID: harus pakai customFetch=undefined jika tidak disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await riwayatGolonganService.getByPegawaiID(10);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/10/riwayat-golongan/',
            { customFetch: undefined }
        );
    });

    it('getByPegawaiID: harus mengembalikan array kosong jika tidak ada riwayat', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        const result = await riwayatGolonganService.getByPegawaiID(10);

        expect(result).toEqual([]);
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getByPegawaiID: harus meneruskan error jika pegawai tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(riwayatGolonganService.getByPegawaiID(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/999/riwayat-golongan/',
            { customFetch: undefined }
        );
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan endpoint /riwayat-golongan/{id}', async () => {
        const mockData = {
            id: 99,
            pegawai_id: 10,
            golongan_id: 5,
            golongan_kategori: 'PNS',
            golongan_kode_ruang: 'III/a',
            golongan_pangkat: 'Penata Muda',
            tmt_golongan: '2020-01-15T00:00:00Z',
            nomor_sk: 'SK/001',
            is_active: true,
            created_at: '2020-01-15T00:00:00Z'
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await riwayatGolonganService.getById(99);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/riwayat-golongan/99',
            { customFetch: undefined }
        );
        expect(result).toEqual(mockData);
    });

    it('getById: harus teruskan customFetch jika disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({ id: 5 } as any);

        const dummyFetch = vi.fn();
        await riwayatGolonganService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/riwayat-golongan/5',
            { customFetch: dummyFetch }
        );
    });

    it('getById: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(riwayatGolonganService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith(
            '/riwayat-golongan/999',
            { customFetch: undefined }
        );
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post dengan endpoint /pegawai/{id}/riwayat-golongan/ + payload', async () => {
        const payload = {
            golongan_id: 5,
            tmt_golongan: '2020-01-15',
            nomor_sk: 'SK/001',
            is_active: true
        };
        const mockResponse = {
            id: 1,
            pegawai_id: 10,
            golongan_id: 5,
            golongan_kategori: 'PNS',
            golongan_kode_ruang: 'III/a',
            golongan_pangkat: 'Penata Muda',
            tmt_golongan: '2020-01-15T00:00:00Z',
            nomor_sk: 'SK/001',
            is_active: true,
            created_at: '2020-01-15T00:00:00Z'
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await riwayatGolonganService.create(10, payload);

        // [Interaction] Pastikan payload tidak hilang
        expect(apiClient.post).toHaveBeenCalledWith(
            '/pegawai/10/riwayat-golongan/',
            payload
        );
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (get/put/delete)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await riwayatGolonganService.create(10, {
            golongan_id: 5,
            tmt_golongan: '2020-01-15',
            is_active: true
        });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error jika golongan_id tidak ada (FK 23503)', async () => {
        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            riwayatGolonganService.create(10, {
                golongan_id: 99999,
                tmt_golongan: '2020-01-15',
                is_active: false
            })
        ).rejects.toThrow('tidak valid');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error jika TMT format salah', async () => {
        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            riwayatGolonganService.create(10, {
                golongan_id: 5,
                tmt_golongan: '15-01-2020',
                is_active: false
            })
        ).rejects.toThrow('tidak valid');
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put dengan endpoint /riwayat-golongan/{id} + payload', async () => {
        const payload = {
            golongan_id: 6,
            tmt_golongan: '2021-06-01',
            nomor_sk: 'SK/002',
            is_active: true
        };
        const mockResponse = {
            id: 3,
            pegawai_id: 10,
            golongan_id: 6,
            golongan_kategori: 'PNS',
            golongan_kode_ruang: 'III/b',
            golongan_pangkat: 'Penata Muda Tingkat I',
            tmt_golongan: '2021-06-01T00:00:00Z',
            nomor_sk: 'SK/002',
            is_active: true,
            created_at: '2021-06-01T00:00:00Z'
        };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await riwayatGolonganService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith(
            '/riwayat-golongan/3',
            payload
        );
        expect(result).toEqual(mockResponse);
    });

    it('update: harus TIDAK memanggil method lain (get/post/delete)', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce({ id: 3 } as any);

        await riwayatGolonganService.update(3, {
            golongan_id: 6,
            tmt_golongan: '2021-06-01',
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
            riwayatGolonganService.update(9999, {
                golongan_id: 6,
                tmt_golongan: '2021-06-01',
                is_active: true
            })
        ).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/riwayat-golongan/9999', expect.any(Object));
    });

    it('update: harus meneruskan error Duplicate (Negative Path)', async () => {
        const mockError = new Error('Data sudah terdaftar');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            riwayatGolonganService.update(3, {
                golongan_id: 6,
                tmt_golongan: '2021-06-01',
                is_active: true
            })
        ).rejects.toThrow('sudah terdaftar');

        expect(apiClient.put).toHaveBeenCalledWith('/riwayat-golongan/3', expect.any(Object));
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint /riwayat-golongan/{id}', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await riwayatGolonganService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/riwayat-golongan/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus TIDAK memanggil method lain (get/post/put)', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await riwayatGolonganService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
    });

    it('delete: harus meneruskan error jika riwayat aktif tidak boleh dihapus', async () => {
        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(riwayatGolonganService.delete(5)).rejects.toThrow('tidak valid');

        expect(apiClient.delete).toHaveBeenCalledWith('/riwayat-golongan/5');
    });

    it('delete: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(riwayatGolonganService.delete(9999)).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.delete).toHaveBeenCalledWith('/riwayat-golongan/9999');
    });
});