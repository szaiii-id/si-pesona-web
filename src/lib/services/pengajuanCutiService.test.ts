import { describe, it, expect, vi, beforeEach } from 'vitest';
import { pengajuanCutiService } from './pengajuanCutiService';
import { apiClient } from '../api/client';
import type {
    PengajuanCuti,
    PengajuanCutiListResponse,
    PengajuanCutiFilter,
    CreatePengajuanCutiRequest,
    UpdatePengajuanCutiRequest,
} from '../types/pengajuan_cuti';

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
// FIXTURE — Payload Dasar (semua field wajib terisi)
// ==========================================
const baseCreatePayload: CreatePengajuanCutiRequest = {
    pegawai_id: 10,
    jenis_cuti_id: 5,
    alasan: 'Keperluan keluarga',              // required, min 3
    tanggal_mulai: '2026-01-15',
    tanggal_selesai: '2026-01-17',
    alamat_selama_cuti: 'Jl. Contoh No. 1',
    telepon_selama_cuti: '081234567890',
    nomor_urut_surat: '1893',
    tanggal_surat: '2026-01-10',
    tanggal_libur: [
        { tanggal: '2026-01-16', keterangan: 'Cuti bersama' }
    ],
};

const baseUpdatePayload: UpdatePengajuanCutiRequest = {
    jenis_cuti_id: 5,
    alasan: 'Updated alasan',
    tanggal_mulai: '2026-01-15',
    tanggal_selesai: '2026-01-17',
    alamat_selama_cuti: 'Jl. Contoh No. 1',
    telepon_selama_cuti: '081234567890',
    nomor_urut_surat: '1893',
    tanggal_surat: '2026-01-10',
    tanggal_libur: [],
};

const basePengajuanResponse: PengajuanCuti = {
    id: 1,
    pegawai_id: 10,
    nama_pegawai: 'Budi Santoso',
    nip: '199001012020011001',
    jabatan: 'Staf',
    golongan: 'III/a',
    satuan_kerja: 'Dinas',
    kategori_pegawai: 'PNS',
    masa_kerja: '5 tahun',
    jenis_cuti_id: 5,
    kode_jenis_cuti: 'TAHUNAN',
    nama_jenis_cuti: 'Cuti Tahunan',
    alasan: 'Keperluan keluarga',
    tanggal_mulai: '2026-01-15',
    tanggal_selesai: '2026-01-17',
    jumlah_hari_kerja: 3,
    alamat_selama_cuti: 'Jl. Contoh No. 1',
    telepon_selama_cuti: '081234567890',
    nomor_urut_surat: '1893',
    nomor_surat_lengkap: '800.1.11.4/ 1893/Dispar/2026',
    tanggal_surat: '2026-01-10',
    sisa_n2: 0,
    sisa_n1: 0,
    sisa_n: 9,
    carry_n2: 0,
    carry_n1: 0,
    sisa_n_rumus: '12 + 0 + 0 - 3 = 9',
    status: 'aktif',
    tanggal_libur: [],
    created_at: '2026-01-10 08:00:00',
    updated_at: '2026-01-10 08:00:00',
};

describe('PengajuanCuti Service Unit Tests', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL (Filter + Pagination)
    // =========================================
    it('getAll: harus memanggil apiClient.get tanpa query jika filter kosong (Happy Path)', async () => {
        const mockData: PengajuanCutiListResponse = {
            data: [basePengajuanResponse],
            pagination: { page: 1, limit: 10, total: 1, total_pages: 1 },
        };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await pengajuanCutiService.getAll();

        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith('/cuti', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    it('getAll: harus kirim semua filter yang valid sebagai query params', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        const filter: PengajuanCutiFilter = {
            pegawai_id: 10,
            jenis_cuti_id: 5,
            status: 'aktif',
            tanggal_dari: '2026-01-01',
            tanggal_sampai: '2026-12-31',
            search: 'budi',
            page: 2,
            limit: 25,
        };

        await pengajuanCutiService.getAll(filter);

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('/cuti?');
        expect(calledUrl).toContain('pegawai_id=10');
        expect(calledUrl).toContain('jenis_cuti_id=5');
        expect(calledUrl).toContain('status=aktif');
        expect(calledUrl).toContain('tanggal_dari=2026-01-01');
        expect(calledUrl).toContain('tanggal_sampai=2026-12-31');
        expect(calledUrl).toContain('search=budi');
        expect(calledUrl).toContain('page=2');
        expect(calledUrl).toContain('limit=25');
    });

    it('getAll: harus skip filter yang undefined/null', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        await pengajuanCutiService.getAll({
            pegawai_id: 10,
            // jenis_cuti_id: undefined → skip
            // status: '' → skip (falsy)
            page: 1,
            limit: 10,
        });

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('pegawai_id=10');
        expect(calledUrl).not.toContain('jenis_cuti_id');
        expect(calledUrl).not.toContain('status');
    });

    it('getAll: harus URL-encode search dengan spasi/simbol', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        await pengajuanCutiService.getAll({ search: 'Budi Santoso' });

        const calledUrl = vi.mocked(apiClient.get).mock.calls[0][0] as string;
        expect(calledUrl).toContain('search=Budi+Santoso');
    });

    it('getAll: harus teruskan customFetch jika disisipkan (SSR)', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        const dummyFetch = vi.fn();
        await pengajuanCutiService.getAll({}, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/cuti', { customFetch: dummyFetch });
    });

    it('getAll: harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
        const mockError = new Error('Server error');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.getAll()).rejects.toThrow('Server error');
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    it('getAll: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce({
            data: [],
            pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
        });

        await pengajuanCutiService.getAll();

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
        vi.mocked(apiClient.get).mockResolvedValueOnce(basePengajuanResponse);

        const result = await pengajuanCutiService.getById(1);

        expect(apiClient.get).toHaveBeenCalledWith('/cuti/1', { customFetch: undefined });
        expect(result).toEqual(basePengajuanResponse);
    });

    it('getById: harus teruskan customFetch jika disisipkan', async () => {
        vi.mocked(apiClient.get).mockResolvedValueOnce(basePengajuanResponse);

        const dummyFetch = vi.fn();
        await pengajuanCutiService.getById(1, dummyFetch);

        expect(apiClient.get).toHaveBeenCalledWith('/cuti/1', { customFetch: dummyFetch });
    });

    it('getById: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.getById(9999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.get).toHaveBeenCalledWith('/cuti/9999', { customFetch: undefined });
    });

    // =========================================
    // 3. CREATE
    // =========================================
    it('create: harus memanggil apiClient.post dengan payload lengkap', async () => {
        const mockResponse = { ...basePengajuanResponse, id: 1 };
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await pengajuanCutiService.create(baseCreatePayload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.post).toHaveBeenCalledWith('/cuti', baseCreatePayload);
        expect(result).toEqual(mockResponse);
    });

    it('create: harus kirim payload persis sesuai (tanpa transformasi)', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce(basePengajuanResponse);

        await pengajuanCutiService.create(baseCreatePayload);

        const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1];
        expect(calledPayload).toEqual(baseCreatePayload);
    });

    it('create: harus kirim tanggal_libur sebagai array', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce(basePengajuanResponse);

        await pengajuanCutiService.create(baseCreatePayload);

        const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1] as CreatePengajuanCutiRequest;
        expect(calledPayload.tanggal_libur).toHaveLength(1);
        expect(calledPayload.tanggal_libur[0].tanggal).toBe('2026-01-16');
        expect(calledPayload.tanggal_libur[0].keterangan).toBe('Cuti bersama');
    });

    it('create: harus handle tanggal_libur kosong', async () => {
        const payload: CreatePengajuanCutiRequest = {
            ...baseCreatePayload,
            tanggal_libur: [],
        };
        vi.mocked(apiClient.post).mockResolvedValueOnce(basePengajuanResponse);

        await pengajuanCutiService.create(payload);

        const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1] as CreatePengajuanCutiRequest;
        expect(calledPayload.tanggal_libur).toEqual([]);
    });

    it('create: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.post).mockResolvedValueOnce(basePengajuanResponse);

        await pengajuanCutiService.create(baseCreatePayload);

        expect(apiClient.post).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('create: harus meneruskan error Validasi (Negative Path)', async () => {
        const payload: CreatePengajuanCutiRequest = {
            ...baseCreatePayload,
            alasan: '', // kosong → invalid
        };
        const mockError = new Error('Validasi gagal: alasan wajib diisi');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.create(payload)).rejects.toThrow('Validasi gagal');
        expect(apiClient.post).toHaveBeenCalledTimes(1);
    });

    it('create: harus meneruskan error Kuota Tidak Cukup (Negative Path)', async () => {
        const mockError = new Error('kuota tidak cukup: sisa 2 hari, diminta 5 hari');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.create(baseCreatePayload)).rejects.toThrow('kuota tidak cukup');
    });

    it('create: harus meneruskan error Overlap Cuti (Negative Path)', async () => {
        const mockError = new Error('tanggal cuti bertabrakan dengan pengajuan lain');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.create(baseCreatePayload)).rejects.toThrow('bertabrakan');
    });

    it('create: harus meneruskan error Forbidden 403 (non-admin, bukan milik sendiri)', async () => {
        const mockError = new Error('Anda hanya bisa mengajukan cuti untuk diri sendiri');
        vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.create(baseCreatePayload)).rejects.toThrow('diri sendiri');
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    it('update: harus memanggil apiClient.put dengan ID di URL + payload', async () => {
        const mockResponse = { ...basePengajuanResponse, id: 1 };
        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await pengajuanCutiService.update(1, baseUpdatePayload);

        expect(apiClient.put).toHaveBeenCalledTimes(1);
        expect(apiClient.put).toHaveBeenCalledWith('/cuti/1', baseUpdatePayload);
        expect(result).toEqual(mockResponse);
    });

    it('update: harus kirim payload persis (tanpa transformasi)', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce(basePengajuanResponse);

        await pengajuanCutiService.update(1, baseUpdatePayload);

        const calledPayload = vi.mocked(apiClient.put).mock.calls[0][1];
        expect(calledPayload).toEqual(baseUpdatePayload);
    });

    it('update: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce(basePengajuanResponse);

        await pengajuanCutiService.update(1, baseUpdatePayload);

        expect(apiClient.put).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
        expect(apiClient.delete).not.toHaveBeenCalled();
    });

    it('update: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.update(9999, baseUpdatePayload))
            .rejects.toThrow('Data tidak ditemukan');

        expect(apiClient.put).toHaveBeenCalledWith('/cuti/9999', baseUpdatePayload);
    });

    it('update: harus meneruskan error Validasi (Negative Path)', async () => {
        const payload: UpdatePengajuanCutiRequest = {
            ...baseUpdatePayload,
            alasan: 'ab', // < min 3
        };
        const mockError = new Error('Validasi gagal');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.update(1, payload)).rejects.toThrow('Validasi gagal');
    });

    it('update: harus meneruskan error Forbidden 403 (bukan milik sendiri) (Negative Path)', async () => {
        const mockError = new Error('Anda hanya bisa mengedit pengajuan cuti diri sendiri');
        vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.update(1, baseUpdatePayload))
            .rejects.toThrow('diri sendiri');
    });

    it('update: ID besar tetap terkirim dengan benar', async () => {
        vi.mocked(apiClient.put).mockResolvedValueOnce(basePengajuanResponse);

        await pengajuanCutiService.update(999999, baseUpdatePayload);

        expect(apiClient.put).toHaveBeenCalledWith('/cuti/999999', baseUpdatePayload);
    });

    // =========================================
    // 5. DELETE
    // =========================================
    it('delete: harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await pengajuanCutiService.delete(1);

        expect(apiClient.delete).toHaveBeenCalledTimes(1);
        expect(apiClient.delete).toHaveBeenCalledWith('/cuti/1');
    });

    it('delete: harus TIDAK memanggil method lain', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await pengajuanCutiService.delete(1);

        expect(apiClient.delete).toHaveBeenCalledTimes(1);
        expect(apiClient.get).not.toHaveBeenCalled();
        expect(apiClient.post).not.toHaveBeenCalled();
        expect(apiClient.put).not.toHaveBeenCalled();
        expect(apiClient.patch).not.toHaveBeenCalled();
    });

    it('delete: harus meneruskan error Not Found (Negative Path)', async () => {
        const mockError = new Error('Data tidak ditemukan');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.delete(9999)).rejects.toThrow('Data tidak ditemukan');
        expect(apiClient.delete).toHaveBeenCalledWith('/cuti/9999');
    });

    it('delete: harus meneruskan error Forbidden 403 (bukan admin & bukan milik sendiri)', async () => {
        const mockError = new Error('Anda hanya bisa menghapus pengajuan cuti diri sendiri');
        vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

        await expect(pengajuanCutiService.delete(1)).rejects.toThrow('diri sendiri');
    });

    it('delete: ID besar tetap terkirim dengan benar', async () => {
        vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined as any);

        await pengajuanCutiService.delete(999999);

        expect(apiClient.delete).toHaveBeenCalledWith('/cuti/999999');
    });
});