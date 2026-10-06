import { describe, it, expect, vi, beforeEach } from 'vitest';
import { kuotaCutiService } from './kuotaCutiService';
import { apiClient } from '../api/client';
import type {
    KuotaCuti,
    KuotaCutiListResponse,
    KuotaCutiFilter,
    UpdateKuotaCutiRequest,
} from '../types/kuota_cuti';

// ==========================================
// MOCKING DEPENDENCIES
// ==========================================
vi.mock('../api/client', () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    }
}));

// ==========================================
// FIXTURE — Data Dasar (semua field terisi)
// ==========================================
const baseKuotaResponse: KuotaCuti = {
    id: 1,
    pegawai_id: 10,
    nama_pegawai: 'Budi Santoso',
    nip: '199001012020011001',
    satuan_kerja: 'Dinas Pendidikan',
    kategori_pegawai: 'PNS',
    jenis_cuti_id: 5,
    kode_jenis_cuti: 'TAHUNAN',
    nama_jenis_cuti: 'Cuti Tahunan',
    tahun: 2026,
    kuota_awal: 12,
    carry_over_n1: 6,
    carry_over_n2: 3,
    terpakai: 5,
    sisa: 16,
    is_manual_override: false,
    created_at: '2026-01-01 08:00:00',
    updated_at: '2026-01-01 08:00:00',
};

const baseUpdatePayload: UpdateKuotaCutiRequest = {
    kuota_awal: 15,
    carry_over_n1: 6,
    carry_over_n2: 3,
    terpakai: 8,
};

describe('KuotaCuti Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL (Filter + Pagination)
    // =========================================
    it('getAll: harus memanggil apiClient.get tanpa query jika filter kosong (Happy Path)', async () => {
        const mockData: KuotaCutiListResponse = {
            data: [baseKuotaResponse],
            pagination: { page: 1, limit: 10, total: 1, total_pages: 1 },
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await kuotaCutiService.getAll();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/kuota-cuti', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getAll: harus kirim semua filter yang valid sebagai query params', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        const filter: KuotaCutiFilter = {
            tahun: 2026,
            pegawai_id: 10,
            jenis_cuti_id: 5,
            search: 'budi',
            page: 2,
            limit: 25,
        };

        await kuotaCutiService.getAll(filter);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('/kuota-cuti?');
        expect(calledUrl).toContain('tahun=2026');
        expect(calledUrl).toContain('pegawai_id=10');
        expect(calledUrl).toContain('jenis_cuti_id=5');
        expect(calledUrl).toContain('search=budi');
        expect(calledUrl).toContain('page=2');
        expect(calledUrl).toContain('limit=25');
    });

    it('getAll: harus skip filter yang undefined/null/0', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        // tahun: 0 → falsy, skip
        // pegawai_id: undefined → skip
        // search: '' → skip
        await kuotaCutiService.getAll({
            tahun: 0,
            pegawai_id: undefined,
            search: '',
            page: 1,
            limit: 10,
        });

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('page=1');
        expect(calledUrl).toContain('limit=10');
        expect(calledUrl).not.toContain('tahun');
        expect(calledUrl).not.toContain('pegawai_id');
        expect(calledUrl).not.toContain('search');
    });

    it('getAll: harus URL-encode search dengan spasi/simbol', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        await kuotaCutiService.getAll({ search: 'Budi Santoso' });

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('search=Budi+Santoso');
    });

    it('getAll: harus teruskan customFetch jika disisipkan (SSR)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        const dummyFetch = vi.fn();
        await kuotaCutiService.getAll({}, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/kuota-cuti', { customFetch: dummyFetch });
    });

    it('getAll: harus gabungkan customFetch + filter', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        const dummyFetch = vi.fn();
        await kuotaCutiService.getAll({ tahun: 2026 }, dummyFetch);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('tahun=2026');
        expect(apiClient.get).toHaveBeenCalledWith(
            expect.stringContaining('/kuota-cuti?tahun=2026'),
            { customFetch: dummyFetch }
        );
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getAll: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        await kuotaCutiService.getAll();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    it('getById: harus memanggil apiClient.get dengan ID di URL', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce(baseKuotaResponse);

        const result = await kuotaCutiService.getById(1);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/kuota-cuti/1', { customFetch: undefined });
        expect(result).toEqual(baseKuotaResponse);
    });

    it('getById: harus teruskan customFetch jika disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce(baseKuotaResponse);

        const dummyFetch = vi.fn();
        await kuotaCutiService.getById(1, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/kuota-cuti/1', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.getById(9999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/kuota-cuti/9999', { customFetch: undefined });
    });

    it('getById: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce(baseKuotaResponse);

        await kuotaCutiService.getById(1);

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('getById: ID besar tetap terkirim dengan benar', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce(baseKuotaResponse);

        await kuotaCutiService.getById(999999);

        expect(apiClient.get).toHaveBeenCalledWith('/kuota-cuti/999999', { customFetch: undefined });
    });

    // =========================================
    // 3. UPDATE (Override Manual)
    // =========================================
    it('update: harus memanggil apiClient.put dengan ID di URL + payload', async () => {
        const mockResponse = { ...baseKuotaResponse, id: 1, is_manual_override: true };
        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await kuotaCutiService.update(1, baseUpdatePayload);

        expect(apiClient.put).toHaveBeenCalledTimes(1);
        expect(apiClient.put).toHaveBeenCalledWith('/kuota-cuti/1', baseUpdatePayload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus kirim payload persis (tanpa transformasi)', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce(baseKuotaResponse);

        await kuotaCutiService.update(1, baseUpdatePayload);

        const calledPayload = vi.mocked(apiClient.put).mock.calls[0][1];
        expect(calledPayload).toEqual(baseUpdatePayload);
    });

    it('update: harus kirim semua 4 field (kuota_awal, carry_over_n1, carry_over_n2, terpakai)', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce(baseKuotaResponse);

        await kuotaCutiService.update(1, baseUpdatePayload);

        const calledPayload = vi.mocked(apiClient.put).mock.calls[0][1] as UpdateKuotaCutiRequest;
        expect(calledPayload.kuota_awal).toBe(15);
        expect(calledPayload.carry_over_n1).toBe(6);
        expect(calledPayload.carry_over_n2).toBe(3);
        expect(calledPayload.terpakai).toBe(8);
    });

    it('update: harus terima nilai 0 (reset override)', async () => {
        const resetPayload: UpdateKuotaCutiRequest = {
            kuota_awal: 0,
            carry_over_n1: 0,
            carry_over_n2: 0,
            terpakai: 0,
        };
        vi.mocked(apiClient.put).mockResolvedValueOnce(baseKuotaResponse);

        await kuotaCutiService.update(1, resetPayload);

        const calledPayload = vi.mocked(apiClient.put).mock.calls[0][1];
        expect(calledPayload).toEqual(resetPayload);
    });

    it('update: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce(baseKuotaResponse);

        await kuotaCutiService.update(1, baseUpdatePayload);

        expect(apiClient.put).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('update: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.update(9999, baseUpdatePayload))
            .rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/kuota-cuti/9999', baseUpdatePayload);
    });

    it('update: harus meneruskan error Validasi (kuota negatif) (Negative Path)', async () => {
        const invalidPayload: UpdateKuotaCutiRequest = {
            kuota_awal: -5,
            carry_over_n1: 0,
            carry_over_n2: 0,
            terpakai: 0,
        };
        const mockError = new Error('Validasi gagal: pastikan input sesuai aturan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.update(1, invalidPayload)).rejects.toThrow('Validasi gagal');
    });

    it('update: harus meneruskan error Forbidden 403 (bukan admin)', async () => {
        const mockError = new Error('Anda tidak memiliki akses');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.update(1, baseUpdatePayload)).rejects.toThrow('tidak memiliki akses');
    });

    it('update: ID besar tetap terkirim dengan benar', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce(baseKuotaResponse);

        await kuotaCutiService.update(999999, baseUpdatePayload);

        expect(apiClient.put).toHaveBeenCalledWith('/kuota-cuti/999999', baseUpdatePayload);
    });

    // =========================================
    // 4. TRIGGER CARRY OVER
    // =========================================
    it('triggerCarryOver: harus memanggil apiClient.post dengan endpoint /carry-over + payload', async () => {
        const mockResponse = { tahun: 2026, jumlah_pegawai: 150 };
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await kuotaCutiService.triggerCarryOver(2026);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith('/kuota-cuti/carry-over', { tahun: 2026 });
        expect(result).toEqual(mockResponse);
    });

    it('triggerCarryOver: harus kirim payload { tahun } saja', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ tahun: 2026, jumlah_pegawai: 0 });

        await kuotaCutiService.triggerCarryOver(2026);

        const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1];
        expect(calledPayload).toEqual({ tahun: 2026 });
        // Pastikan tidak ada field lain
        expect(Object.keys(calledPayload as object)).toEqual(['tahun']);
    });

    it('triggerCarryOver: harus handle response dengan 0 pegawai (edge case)', async () => {
        const mockResponse = { tahun: 2030, jumlah_pegawai: 0 };
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await kuotaCutiService.triggerCarryOver(2030);

        expect(result.jumlah_pegawai).toBe(0);
        expect(result.tahun).toBe(2030);
    });

    it('triggerCarryOver: harus handle response dengan banyak pegawai', async () => {
        const mockResponse = { tahun: 2026, jumlah_pegawai: 5000 };
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await kuotaCutiService.triggerCarryOver(2026);

        expect(result.jumlah_pegawai).toBe(5000);
    });

    it('triggerCarryOver: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ tahun: 2026, jumlah_pegawai: 100 });

        await kuotaCutiService.triggerCarryOver(2026);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('triggerCarryOver: harus meneruskan error Not Found (TAHUNAN tidak ada) (Negative Path)', async () => {
        const mockError = new Error('Jenis cuti TAHUNAN tidak ditemukan');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.triggerCarryOver(2026))
            .rejects.toThrow('TAHUNAN tidak ditemukan');
    });

    it('triggerCarryOver: harus meneruskan error Validasi (tahun < 2000) (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: tahun minimal 2000');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.triggerCarryOver(1999)).rejects.toThrow('Validasi gagal');
    });

    it('triggerCarryOver: harus meneruskan error Validasi (tahun > 2100) (Negative Path)', async () => {
        const mockError = new Error('Validasi gagal: tahun maksimal 2100');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.triggerCarryOver(2101)).rejects.toThrow('Validasi gagal');
    });

    it('triggerCarryOver: harus meneruskan error Server 500 (Negative Path)', async () => {
        const mockError = new Error('Internal Server Error');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(kuotaCutiService.triggerCarryOver(2026))
            .rejects.toThrow('Internal Server Error');
    });

    it('triggerCarryOver: boundary tahun 2000 (min) tetap terkirim', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ tahun: 2000, jumlah_pegawai: 10 });

        await kuotaCutiService.triggerCarryOver(2000);

        expect(apiClient.post).toHaveBeenCalledWith('/kuota-cuti/carry-over', { tahun: 2000 });
    });

    it('triggerCarryOver: boundary tahun 2100 (max) tetap terkirim', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce({ tahun: 2100, jumlah_pegawai: 10 });

        await kuotaCutiService.triggerCarryOver(2100);

        expect(apiClient.post).toHaveBeenCalledWith('/kuota-cuti/carry-over', { tahun: 2100 });
    });
});