import { describe, it, expect, vi, beforeEach } from 'vitest';
import { jabatanService } from './jabatanService';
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

describe('Jabatan Service Unit Tests', () => {

    beforeEach(() => {
        // Bersihkan riwayat panggilan mock sebelum tiap test
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint /jabatan dan customFetch (Happy Path)', async () => {
        const mockData = [
            { id: 1, nama_jabatan: 'Kepala Bagian Umum', jenis_id: 1, eselon_id: 3 }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await jabatanService.getAll(dummyFetch);

        // [Interaction] Memastikan method API yang dipanggil benar
        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/jabatan', { customFetch: dummyFetch });

        // [Happy Path] Memastikan balasan dari API diteruskan ke pemanggil
        expect(result).toEqual(mockData);
    });

    it('getAll: harus mengembalikan array kosong jika tidak ada data', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        const result = await jabatanService.getAll();

        expect(result).toEqual([]);
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getAll: harus tetap bekerja tanpa customFetch (SSR fallback)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await jabatanService.getAll();

        expect(apiClient.get).toHaveBeenCalledWith('/jabatan', { customFetch: undefined });
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(jabatanService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = { id: 99, nama_jabatan: 'Sekretaris', jenis_id: 1, eselon_id: 4 };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await jabatanService.getById(99);

        // [Interaction] Pastikan string ID disisipkan ke endpoint dengan benar
        expect(apiClient.get).toHaveBeenCalledWith('/jabatan/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus memanggil apiClient.get dengan customFetch jika disisipkan', async () => {
        const mockData = { id: 5, nama_jabatan: 'Analis', jenis_id: 2, eselon_id: 5 };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        await jabatanService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/jabatan/5', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error jika data tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(jabatanService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/jabatan/999', { customFetch: undefined });
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post beserta payload body lengkap', async () => {
        const payload = {
            nama_jabatan: 'Kepala Sub Bagian',
            jenis_id: 1,
            eselon_id: 4
        };
        const mockResponse = { id: 2, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await jabatanService.create(payload);

        // [Interaction] Pastikan payload tidak hilang di tengah jalan
        expect(apiClient.post).toHaveBeenCalledWith('/jabatan', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (put/delete/get)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await jabatanService.create({
            nama_jabatan: 'Staf',
            jenis_id: 1,
            eselon_id: 5
        });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error validasi dari backend (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: nama_jabatan wajib diisi');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            jabatanService.create({ nama_jabatan: '', jenis_id: 1, eselon_id: 1 })
        ).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error UNIQUE constraint jika kombinasi duplikat (Negative Path)', async () => {
        // Sesuai skema: UNIQUE (nama_jabatan, jenis_id, eselon_id)
        const mockError = new Error('Data jabatan sudah ada');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            jabatanService.create({
                nama_jabatan: 'Kepala Bagian Umum',
                jenis_id: 1,
                eselon_id: 3
            })
        ).rejects.toThrow('sudah ada');

        expect(apiClient.post).toHaveBeenCalledWith('/jabatan', {
            nama_jabatan: 'Kepala Bagian Umum',
            jenis_id: 1,
            eselon_id: 3
        });
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        const payload = {
            nama_jabatan: 'Kepala Bidang',
            jenis_id: 1,
            eselon_id: 2
        };
        const mockResponse = { id: 3, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await jabatanService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/jabatan/3', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus meneruskan error jika apiClient.put gagal (Negative Path)', async () => {
        const mockError = new Error('Jabatan dengan kombinasi tersebut sudah ada');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            jabatanService.update(3, {
                nama_jabatan: 'Duplikat',
                jenis_id: 1,
                eselon_id: 3
            })
        ).rejects.toThrow('sudah ada');

        expect(apiClient.put).toHaveBeenCalledWith('/jabatan/3', {
            nama_jabatan: 'Duplikat',
            jenis_id: 1,
            eselon_id: 3
        });
    });

    it('update: harus meneruskan error jika ID tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            jabatanService.update(999, {
                nama_jabatan: 'Test',
                jenis_id: 1,
                eselon_id: 1
            })
        ).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/jabatan/999', expect.any(Object));
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await jabatanService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/jabatan/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus meneruskan lemparan error jika apiClient.delete gagal (Negative Path)', async () => {
        // Skenario: Data sedang dipakai berelasi di DB (FK RESTRICT), backend menolak hapus
        const mockError = new Error('Jabatan sedang digunakan oleh pegawai');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        // [Negative Path] Pastikan service tidak menelan error, tapi melemparnya kembali
        await expect(jabatanService.delete(5)).rejects.toThrow('Jabatan sedang digunakan oleh pegawai');

        // Memastikan endpoint-nya tetap dipanggil dengan ID 5
        expect(apiClient.delete).toHaveBeenCalledWith('/jabatan/5');
    });
});