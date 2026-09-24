import { describe, it, expect, vi, beforeEach } from 'vitest';
import { pegawaiService } from './pegawaiService';
import { apiClient } from '../api/client';
import type {
    CreatePegawaiRequest,
    UpdatePegawaiRequest
} from '$lib/types/pegawai';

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

describe('Pegawai Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL (Search + Pagination)
    // =========================================
    it('getAll: harus memanggil apiClient.get dengan endpoint + query params + customFetch (Happy Path)', async () => {
        const mockData = {
            data: [
                { id: 1, nama: 'Budi Santoso', nip: '199001012020011001', status_pegawai_id: 1 }
            ],
            pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const dummyFetch = vi.fn();
        const result = await pegawaiService.getAll('budi', 1, 10, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai?search=budi&page=1&limit=10',
            { customFetch: dummyFetch }
        );
        expect(result).toEqual(mockData);
    });

    it('getAll: harus pakai default search="", page=1, limit=10 jika tidak diisi', async () => {
        const mockData = {
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        await pegawaiService.getAll();

        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai?search=&page=1&limit=10',
            { customFetch: undefined }
        );
    });

    it('getAll: harus URL-encode search yang mengandung spasi/simbol', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        await pegawaiService.getAll('Budi Santoso', 1, 10);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('/pegawai?search=Budi+Santoso&page=1&limit=10');
    });

    it('getAll: harus mempertahankan customFetch saat search kosong', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
        });

        const dummyFetch = vi.fn();
        await pegawaiService.getAll('', 1, 10, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai?search=&page=1&limit=10',
            { customFetch: dummyFetch }
        );
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID di URL', async () => {
        const mockData = {
            id: 5,
            nama: 'Budi Santoso',
            nip: '199001012020011001',
            status_pegawai_id: 1
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await pegawaiService.getById(5);

        expect(apiClient.get).toHaveBeenCalledWith('/pegawai/5', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getById: harus teruskan customFetch jika disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({ id: 5 } as any);

        const dummyFetch = vi.fn();
        await pegawaiService.getById(5, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/pegawai/5', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.getById(9999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/pegawai/9999', { customFetch: undefined });
    });

    // =========================================
    // 3. GET BY NIP
    // =========================================
    it('getByNIP: harus memanggil apiClient.get dengan NIP di URL /pegawai/nip/{nip}', async () => {
        const mockData = {
            id: 5,
            nama: 'Budi Santoso',
            nip: '199001012020011001'
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await pegawaiService.getByNIP('199001012020011001');

        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/nip/199001012020011001',
            { customFetch: undefined }
        );
        expect(result).toEqual(mockData);
    });

    it('getByNIP: harus teruskan customFetch jika disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({ id: 5 } as any);

        const dummyFetch = vi.fn();
        await pegawaiService.getByNIP('199001012020011001', dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith(
            '/pegawai/nip/199001012020011001',
            { customFetch: dummyFetch }
        );
    });

    it('getByNIP: harus meneruskan error jika NIP tidak ditemukan (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.getByNIP('999')).rejects.toThrow('Data tidak ditemukan');
    });

    // =========================================
    // 4. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post dengan payload lengkap (2 TMT terpisah)', async () => {
        const payload: CreatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: 'Budi Santoso',
            golongan_id: 1,
            tmt_golongan: '2020-01-15',
            nomor_sk_golongan: 'SK-GOL/2020',
            jabatan_id: 1,
            satuan_kerja_id: 1,
            tmt_jabatan: '2020-01-15',
            nomor_sk_jabatan: 'SK-JAB/2020'
        };
        const mockResponse = { id: 1, ...payload };

        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await pegawaiService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/pegawai', payload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus menerima payload dengan NIP + Password (bikin akun login)', async () => {
        const payload: CreatePegawaiRequest = {
            nip: '199001012020011001',
            password: 'rahasia123',
            role: 'pegawai',
            status_pegawai_id: 1,
            nama: 'Budi Santoso',
            golongan_id: 1,
            tmt_golongan: '2020-01-15',
            jabatan_id: 1,
            satuan_kerja_id: 1,
            tmt_jabatan: '2020-01-15'
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await pegawaiService.create(payload);

        expect(apiClient.post).toHaveBeenCalledWith('/pegawai', payload);
    });

    it('create: harus TIDAK memanggil method lain (get/put/delete)', async () => {
        const payload: CreatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: 'Budi',
            golongan_id: 1,
            tmt_golongan: '2020-01-15',
            jabatan_id: 1,
            satuan_kerja_id: 1,
            tmt_jabatan: '2020-01-15'
        };

        vi.mocked(apiClient.post).mockResolvedValueOnce({ id: 1 } as any);

        await pegawaiService.create(payload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error validasi (Negative Path)', async () => {
        const payload: CreatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: '',
            golongan_id: 1,
            tmt_golongan: '2020-01-15',
            jabatan_id: 1,
            satuan_kerja_id: 1,
            tmt_jabatan: '2020-01-15'
        };

        const mockError = new Error('Validasi gagal: nama wajib diisi');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.create(payload)).rejects.toThrow('Validasi gagal');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error Duplicate NIP (23505)', async () => {
        const payload: CreatePegawaiRequest = {
            nip: '199001012020011001',
            password: 'rahasia123',
            status_pegawai_id: 1,
            nama: 'Budi',
            golongan_id: 1,
            tmt_golongan: '2020-01-15',
            jabatan_id: 1,
            satuan_kerja_id: 1,
            tmt_jabatan: '2020-01-15'
        };

        const mockError = new Error('Data sudah terdaftar');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.create(payload)).rejects.toThrow('sudah terdaftar');

        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error Foreign Key (23503) jika golongan_id tidak ada', async () => {
        const payload: CreatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: 'Budi',
            golongan_id: 99999,
            tmt_golongan: '2020-01-15',
            jabatan_id: 1,
            satuan_kerja_id: 1,
            tmt_jabatan: '2020-01-15'
        };

        const mockError = new Error('Format input tidak valid');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.create(payload)).rejects.toThrow('tidak valid');
    });

    // =========================================
    // 5. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put dengan ID di URL + payload', async () => {
        const payload: UpdatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: 'Budi Updated',
            gelar_belakang: 'M.Kom.'
        };
        const mockResponse = { id: 5, ...payload };

        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await pegawaiService.update(5, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/pegawai/5', payload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus TIDAK memanggil method lain (get/post/delete)', async () => {
        const payload: UpdatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: 'Budi'
        };

        vi.mocked(apiClient.put).mockResolvedValueOnce({ id: 5 } as any);

        await pegawaiService.update(5, payload);

        expect(apiClient.put).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('update: harus meneruskan error Duplicate (Negative Path)', async () => {
        const payload: UpdatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: 'Duplikat'
        };

        const mockError = new Error('Data sudah terdaftar');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.update(5, payload)).rejects.toThrow('sudah terdaftar');

        expect(apiClient.put).toHaveBeenCalledWith('/pegawai/5', expect.any(Object));
    });

    it('update: harus meneruskan error Not Found (Negative Path)', async () => {
        const payload: UpdatePegawaiRequest = {
            status_pegawai_id: 1,
            nama: 'Test'
        };

        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.update(9999, payload)).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/pegawai/9999', expect.any(Object));
    });

    // =========================================
    // 6. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await pegawaiService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledWith('/pegawai/5');
        expect(apiClient.delete).toHaveBeenCalledTimes(1);
    });

    it('delete: harus meneruskan error Foreign Key Restrict (Negative Path)', async () => {
        const mockError = new Error('Pegawai tidak bisa dihapus karena masih terhubung data lain');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.delete(5)).rejects.toThrow('tidak bisa dihapus');

        expect(apiClient.delete).toHaveBeenCalledWith('/pegawai/5');
    });

    it('delete: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(pegawaiService.delete(9999)).rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.delete).toHaveBeenCalledWith('/pegawai/9999');
    });

    it('delete: TIDAK memanggil method lain (get/post/put)', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await pegawaiService.delete(5);

        expect(apiClient.delete).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
    });
});