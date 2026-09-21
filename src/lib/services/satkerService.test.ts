import { describe, it, expect, vi, beforeEach } from 'vitest';
import { satkerService } from './satkerService';
import { apiClient } from '../api/client';

// ==========================================
// MOCKING DEPENDENCIES
// ==========================================
// Kita memalsukan apiClient agar tidak menembak jaringan asli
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
        // Bersihkan riwayat panggilan mock sebelum tiap test
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint /satker dan customFetch (Happy Path)', async () => {
        const mockData = [{ id: 1, nama_satuan_kerja: 'Bidang A' }];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await satkerService.getAll(dummyFetch);

        // [Interaction] Memastikan method API yang dipanggil benar
        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/satker', { customFetch: dummyFetch });

        // [Happy Path] Memastikan balasan dari API diteruskan ke pemanggil
        expect(result).toEqual(mockData);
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
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = { id: 99, nama_satuan_kerja: 'Bidang Z' };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await satkerService.getById(99);

        // [Interaction] Pastikan string ID disisipkan ke endpoint dengan benar
        expect(apiClient.get).toHaveBeenCalledWith('/satker/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus memanggil apiClient.get dengan customFetch jika disisipkan', async () => {
        const mockData = { id: 5, nama_satuan_kerja: 'Bidang X' };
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
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post beserta payload body', async () => {
        const payload = { nama_satuan_kerja: 'Bidang Baru' };
        const mockResponse = { id: 2, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.create(payload);

        // [Interaction] Pastikan payload tidak hilang di tengah jalan
        expect(apiClient.post).toHaveBeenCalledWith('/satker', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (put/delete/get)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await satkerService.create({ nama_satuan_kerja: 'Bidang' });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error jika apiClient.post gagal (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: nama tidak boleh kosong');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            satkerService.create({ nama_satuan_kerja: '' })
        ).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        const payload = { nama_satuan_kerja: 'Bidang Update' };
        const mockResponse = { id: 3, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/satker/3', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus meneruskan error jika apiClient.put gagal (Negative Path)', async () => {
        const mockError = new Error('Nama satuan kerja sudah dipakai');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            satkerService.update(3, { nama_satuan_kerja: 'Duplikat' })
        ).rejects.toThrow('sudah dipakai');

        expect(apiClient.put).toHaveBeenCalledWith('/satker/3', { nama_satuan_kerja: 'Duplikat' });
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await satkerService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/satker/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus meneruskan lemparan error jika apiClient.delete gagal (Negative Path)', async () => {
        // Skenario: Data sedang dipakai berelasi di DB, backend menolak hapus
        const mockError = new Error('Satker sedang digunakan oleh pegawai');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        // [Negative Path] Pastikan service tidak menelan error, tapi melemparnya kembali
        await expect(satkerService.delete(5)).rejects.toThrow('Satker sedang digunakan oleh pegawai');

        // Memastikan endpoint-nya tetap dipanggil dengan ID 5
        expect(apiClient.delete).toHaveBeenCalledWith('/satker/5');
    });
});