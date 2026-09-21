import { describe, it, expect, vi, beforeEach } from 'vitest';
import { jenisService } from './jenisService';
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

describe('Jenis Service Unit Tests', () => {

    beforeEach(() => {
        // Bersihkan riwayat panggilan mock sebelum tiap test
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint /jenis dan customFetch (Happy Path)', async () => {
        const mockData = [{ id: 1, nama_jenis: 'Struktural' }];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await jenisService.getAll(dummyFetch);

        // [Interaction] Memastikan method API yang dipanggil benar
        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/jenis', { customFetch: dummyFetch });

        // [Happy Path] Memastikan balasan dari API diteruskan ke pemanggil
        expect(result).toEqual(mockData);
    });

    it('getAll: harus tetap bekerja tanpa customFetch (SSR fallback)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await jenisService.getAll();

        expect(apiClient.get).toHaveBeenCalledWith('/jenis', { customFetch: undefined });
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(jenisService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = { id: 99, nama_jenis: 'JFT' };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await jenisService.getById(99);

        // [Interaction] Pastikan string ID disisipkan ke endpoint dengan benar
        expect(apiClient.get).toHaveBeenCalledWith('/jenis/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus memanggil apiClient.get dengan customFetch jika disisipkan', async () => {
        const mockData = { id: 5, nama_jenis: 'JFU' };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        await jenisService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/jenis/5', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error jika data tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(jenisService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/jenis/999', { customFetch: undefined });
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post beserta payload body', async () => {
        const payload = { nama_jenis: 'JFU' };
        const mockResponse = { id: 2, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await jenisService.create(payload);

        // [Interaction] Pastikan payload tidak hilang di tengah jalan
        expect(apiClient.post).toHaveBeenCalledWith('/jenis', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (put/delete/get)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await jenisService.create({ nama_jenis: 'Struktural' });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error jika apiClient.post gagal (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: nama tidak boleh kosong');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            jenisService.create({ nama_jenis: '' })
        ).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        const payload = { nama_jenis: 'PPPK' };
        const mockResponse = { id: 3, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await jenisService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/jenis/3', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus meneruskan error jika apiClient.put gagal (Negative Path)', async () => {
        const mockError = new Error('Nama jenis sudah dipakai');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            jenisService.update(3, { nama_jenis: 'Duplikat' })
        ).rejects.toThrow('sudah dipakai');

        expect(apiClient.put).toHaveBeenCalledWith('/jenis/3', { nama_jenis: 'Duplikat' });
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await jenisService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/jenis/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus meneruskan lemparan error jika apiClient.delete gagal (Negative Path)', async () => {
        // Skenario: Data sedang dipakai berelasi di DB, backend menolak hapus
        const mockError = new Error('Jenis sedang digunakan oleh pegawai');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        // [Negative Path] Pastikan service tidak menelan error, tapi melemparnya kembali
        await expect(jenisService.delete(5)).rejects.toThrow('Jenis sedang digunakan oleh pegawai');

        // Memastikan endpoint-nya tetap dipanggil dengan ID 5
        expect(apiClient.delete).toHaveBeenCalledWith('/jenis/5');
    });
});