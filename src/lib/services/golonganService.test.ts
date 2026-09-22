import { describe, it, expect, vi, beforeEach } from 'vitest';
import { golonganService } from './golonganService';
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

describe('Golongan Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint /golongan dan customFetch (Happy Path)', async () => {
        const mockData = [
            {
                id: 1,
                kategori: 'PNS',
                kode_ruang: 'III/a',
                nama_pangkat: 'Penata Muda',
                keterangan: ''
            }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await golonganService.getAll(dummyFetch);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/golongan', { customFetch: dummyFetch });

        expect(result).toEqual(mockData);
    });

    it('getAll: harus mengembalikan array kosong jika tidak ada data', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        const result = await golonganService.getAll();

        expect(result).toEqual([]);
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getAll: harus tetap bekerja tanpa customFetch (SSR fallback)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce([]);

        await golonganService.getAll();

        expect(apiClient.get).toHaveBeenCalledWith('/golongan', { customFetch: undefined });
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(golonganService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getAll: harus mengembalikan beberapa data dengan urutan tetap', async () => {
        const mockData = [
            { id: 1, kategori: 'PNS', kode_ruang: 'I/a', nama_pangkat: 'Juru Muda', keterangan: '' },
            { id: 2, kategori: 'PNS', kode_ruang: 'I/b', nama_pangkat: 'Juru Muda Tingkat I', keterangan: '' },
            { id: 3, kategori: 'PPPK', kode_ruang: 'IX', nama_pangkat: 'Lulusan S1', keterangan: '' }
        ];
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await golonganService.getAll();

        expect(result).toHaveLength(3);
        expect(result[0].kode_ruang).toBe('I/a');
        expect(result[2].kategori).toBe('PPPK');
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = {
            id: 99,
            kategori: 'PNS',
            kode_ruang: 'IV/a',
            nama_pangkat: 'Pembina',
            keterangan: 'Test'
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await golonganService.getById(99);

        expect(apiClient.get).toHaveBeenCalledWith('/golongan/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus memanggil apiClient.get dengan customFetch jika disisipkan', async () => {
        const mockData = {
            id: 5,
            kategori: 'PPPK',
            kode_ruang: 'IX',
            nama_pangkat: 'Lulusan S1',
            keterangan: ''
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        await golonganService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/golongan/5', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error jika data tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(golonganService.getById(999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/golongan/999', { customFetch: undefined });
    });

    it('getById: harus tetap memanggil URL dengan ID negatif (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(golonganService.getById(-1)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/golongan/-1', { customFetch: undefined });
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post beserta payload body lengkap', async () => {
        const payload = {
            kategori: 'PNS',
            kode_ruang: 'III/a',
            nama_pangkat: 'Penata Muda',
            keterangan: 'Test'
        };
        const mockResponse = { id: 2, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await golonganService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/golongan', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus TIDAK memanggil method lain (put/delete/get)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await golonganService.create({
            kategori: 'PNS',
            kode_ruang: 'I/a',
            nama_pangkat: 'Juru Muda',
            keterangan: ''
        });

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
        expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error validasi dari backend (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: kategori wajib diisi');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            golonganService.create({
                kategori: '',
                kode_ruang: 'III/a',
                nama_pangkat: 'Penata',
                keterangan: ''
            })
        ).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error UNIQUE constraint jika kombinasi duplikat (Negative Path)', async () => {
        // Sesuai skema: UNIQUE (kategori, kode_ruang)
        const mockError = new Error('Data golongan sudah ada');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(
            golonganService.create({
                kategori: 'PNS',
                kode_ruang: 'III/a',
                nama_pangkat: 'Penata Muda',
                keterangan: ''
            })
        ).rejects.toThrow('sudah ada');

        expect(apiClient.post).toHaveBeenCalledWith('/golongan', {
            kategori: 'PNS',
            kode_ruang: 'III/a',
            nama_pangkat: 'Penata Muda',
            keterangan: ''
        });
    });

    it('create: harus berhasil menyimpan data PPPK tanpa keterangan', async () => {
        const payload = {
            kategori: 'PPPK',
            kode_ruang: 'IX',
            nama_pangkat: 'Lulusan S1',
            keterangan: ''
        };
        const mockResponse = { id: 19, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await golonganService.create(payload);

        expect(result.kategori).toBe('PPPK');
        expect(result.keterangan).toBe('');
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        const payload = {
            kategori: 'PNS',
            kode_ruang: 'III/b',
            nama_pangkat: 'Penata Muda Tingkat I',
            keterangan: 'Diperbarui'
        };
        const mockResponse = { id: 3, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await golonganService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/golongan/3', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus meneruskan error jika apiClient.put gagal (Negative Path)', async () => {
        const mockError = new Error('Golongan dengan kombinasi tersebut sudah ada');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            golonganService.update(3, {
                kategori: 'PNS',
                kode_ruang: 'III/a',
                nama_pangkat: 'Duplikat',
                keterangan: ''
            })
        ).rejects.toThrow('sudah ada');

        expect(apiClient.put).toHaveBeenCalledWith('/golongan/3', {
            kategori: 'PNS',
            kode_ruang: 'III/a',
            nama_pangkat: 'Duplikat',
            keterangan: ''
        });
    });

    it('update: harus meneruskan error jika ID tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(
            golonganService.update(999, {
                kategori: 'PNS',
                kode_ruang: 'III/a',
                nama_pangkat: 'Test',
                keterangan: ''
            })
        ).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/golongan/999', expect.any(Object));
    });

    it('update: harus bisa mengganti kategori dari PNS ke PPPK', async () => {
        const payload = {
            kategori: 'PPPK',
            kode_ruang: 'IX',
            nama_pangkat: 'Lulusan S1',
            keterangan: 'Ganti kategori'
        };
        const mockResponse = { id: 5, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await golonganService.update(5, payload);

        expect(result.kategori).toBe('PPPK');
        expect(result.kode_ruang).toBe('IX');
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await golonganService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/golongan/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus meneruskan lemparan error jika apiClient.delete gagal (Negative Path)', async () => {
        // Skenario: Data sedang dipakai berelasi di DB (FK RESTRICT), backend menolak hapus
        const mockError = new Error('Golongan sedang digunakan oleh pegawai');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(golonganService.delete(5)).rejects.toThrow('Golongan sedang digunakan oleh pegawai');
        expect(apiClient.delete).toHaveBeenCalledWith('/golongan/5');
    });

    it('delete: harus tetap memanggil URL dengan ID yang benar meski error', async () => {
        vi.mocked(apiClient.delete).mockRejectedValueOnce(new Error('Not found'));

        await expect(golonganService.delete(9999)).rejects.toThrow('Not found');
        expect(apiClient.delete).toHaveBeenCalledWith('/golongan/9999');
    });
});