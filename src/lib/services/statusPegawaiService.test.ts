import { describe, it, expect, vi, beforeEach } from 'vitest';
import { statusPegawaiService } from './statusPegawaiService';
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

describe('Status Pegawai Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint /status-pegawai dan customFetch (Happy Path)', async () => {
        const mockData = [
            { id: 1, nama_status: 'PNS' },
            { id: 2, nama_status: 'PPPK' }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await statusPegawaiService.getAll(dummyFetch);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/status-pegawai', { customFetch: dummyFetch });

        expect(result).toEqual(mockData);
    });

    it('getAll: harus mengembalikan array kosong jika tidak ada data', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        const result = await statusPegawaiService.getAll();

        expect(result).toEqual([]);
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getAll: harus tetap bekerja tanpa customFetch (SSR fallback)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await statusPegawaiService.getAll();

        expect(apiClient.get).toHaveBeenCalledWith('/status-pegawai', { customFetch: undefined });
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(statusPegawaiService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = { id: 99, nama_status: 'Honorer' };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await statusPegawaiService.getById(99);

        expect(apiClient.get).toHaveBeenCalledWith('/status-pegawai/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus memanggil apiClient.get dengan customFetch jika disisipkan', async () => {
        const mockData = { id: 5, nama_status: 'Tenaga Kontrak' };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        await statusPegawaiService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/status-pegawai/5', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error jika data tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(statusPegawaiService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/status-pegawai/999', { customFetch: undefined });
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post beserta payload body', async () => {
        const payload = { nama_status: 'PNS' };
        const mockResponse = { id: 2, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await statusPegawaiService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/status-pegawai', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (put/delete/get)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await statusPegawaiService.create({ nama_status: 'PPPK' });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error validasi dari backend (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: nama_status wajib diisi');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            statusPegawaiService.create({ nama_status: '' })
        ).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error UNIQUE constraint jika duplikat (Negative Path)', async () => {
        const mockError = new Error('Data status pegawai sudah ada');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            statusPegawaiService.create({ nama_status: 'PNS' })
        ).rejects.toThrow('sudah ada');

        expect(apiClient.post).toHaveBeenCalledWith('/status-pegawai', { nama_status: 'PNS' });
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        const payload = { nama_status: 'PNS Updated' };
        const mockResponse = { id: 3, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await statusPegawaiService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/status-pegawai/3', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus meneruskan error jika apiClient.put gagal (Negative Path)', async () => {
        const mockError = new Error('Status pegawai sudah ada');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            statusPegawaiService.update(3, { nama_status: 'Duplikat' })
        ).rejects.toThrow('sudah ada');

        expect(apiClient.put).toHaveBeenCalledWith('/status-pegawai/3', { nama_status: 'Duplikat' });
    });

    it('update: harus meneruskan error jika ID tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            statusPegawaiService.update(999, { nama_status: 'Test' })
        ).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/status-pegawai/999', expect.any(Object));
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await statusPegawaiService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/status-pegawai/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus meneruskan lemparan error jika apiClient.delete gagal (Negative Path)', async () => {
        const mockError = new Error('Status pegawai sedang digunakan oleh pegawai');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(statusPegawaiService.delete(5)).rejects.toThrow('sedang digunakan');

        expect(apiClient.delete).toHaveBeenCalledWith('/status-pegawai/5');
    });
});