import { describe, it, expect, vi, beforeEach } from 'vitest';
import { eselonService } from './eselonService';
import { apiClient } from '$lib/api/client';

// ==========================================
// MOCKING DEPENDENCIES
// ==========================================
// Kita memalsukan apiClient agar tidak menembak jaringan asli
vi.mock('$lib/api/client', () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    }
}));

describe('Eselon Service Unit Tests', () => {

    beforeEach(() => {
        // Bersihkan riwayat panggilan mock sebelum tiap test
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint /eselon dan customFetch (Happy Path)', async () => {
        const mockData = [{ id: 1, nama_eselon: 'Eselon I.a', tingkat: 1 }];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await eselonService.getAll(dummyFetch);

        // [Interaction] Memastikan method API yang dipanggil benar
        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/eselon', { customFetch: dummyFetch });

        // [Happy Path] Memastikan balasan dari API diteruskan ke pemanggil
        expect(result).toEqual(mockData);
    });

    it('getAll: harus tetap bekerja tanpa customFetch (SSR fallback)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await eselonService.getAll();

        expect(apiClient.get).toHaveBeenCalledWith('/eselon', { customFetch: undefined });
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(eselonService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = { id: 99, nama_eselon: 'Eselon II.a', tingkat: 2 };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await eselonService.getById(99);

        // [Interaction] Pastikan string ID disisipkan ke endpoint dengan benar
        expect(apiClient.get).toHaveBeenCalledWith('/eselon/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus memanggil apiClient.get dengan customFetch jika disisipkan', async () => {
        const mockData = { id: 5, nama_eselon: 'Eselon III.a', tingkat: 3 };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        await eselonService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/eselon/5', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error jika data tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(eselonService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/eselon/999', { customFetch: undefined });
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post beserta payload body', async () => {
        // ✅ FIX: tambah `tingkat` (wajib di CreateEselonRequest)
        const payload = { nama_eselon: 'Eselon IV.a', tingkat: 4 };
        const mockResponse = { id: 2, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await eselonService.create(payload);

        // [Interaction] Pastikan payload tidak hilang di tengah jalan
        expect(apiClient.post).toHaveBeenCalledWith('/eselon', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (put/delete/get)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        // ✅ FIX: tambah `tingkat`
        await eselonService.create({ nama_eselon: 'Eselon I.a', tingkat: 1 });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error jika apiClient.post gagal (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: nama tidak boleh kosong');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        // ✅ FIX: tambah `tingkat` (meskipun nama kosong — test negative path)
        await expect(
            eselonService.create({ nama_eselon: '', tingkat: 1 })
        ).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        // ✅ FIX: tambah `tingkat` (wajib di UpdateEselonRequest)
        const payload = { nama_eselon: 'Eselon III.b', tingkat: 3 };
        const mockResponse = { id: 3, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await eselonService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/eselon/3', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus meneruskan error jika apiClient.put gagal (Negative Path)', async () => {
        const mockError = new Error('Nama eselon sudah dipakai');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        // ✅ FIX: tambah `tingkat`
        await expect(
            eselonService.update(3, { nama_eselon: 'Duplikat', tingkat: 3 })
        ).rejects.toThrow('sudah dipakai');

        expect(apiClient.put).toHaveBeenCalledWith('/eselon/3', {
            nama_eselon: 'Duplikat',
            tingkat: 3,
        });
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await eselonService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/eselon/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus meneruskan lemparan error jika apiClient.delete gagal (Negative Path)', async () => {
        // Skenario: Data sedang dipakai berelasi di DB, backend menolak hapus
        const mockError = new Error('Eselon sedang digunakan oleh pegawai');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        // [Negative Path] Pastikan service tidak menelan error, tapi melemparnya kembali
        await expect(eselonService.delete(5)).rejects.toThrow('Eselon sedang digunakan oleh pegawai');

        // Memastikan endpoint-nya tetap dipanggil dengan ID 5
        expect(apiClient.delete).toHaveBeenCalledWith('/eselon/5');
    });
});