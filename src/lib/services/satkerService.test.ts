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

    // ---------------------------------------------------------
    // 1. INTERACTION & HAPPY PATH: getAll
    // ---------------------------------------------------------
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

    // ---------------------------------------------------------
    // 2. INTERACTION & HAPPY PATH: getById
    // ---------------------------------------------------------
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = { id: 99, nama_satuan_kerja: 'Bidang Z' };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await satkerService.getById(99);

        // [Interaction] Pastikan string ID disisipkan ke endpoint dengan benar
        expect(apiClient.get).toHaveBeenCalledWith('/satker/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    // ---------------------------------------------------------
    // 3. INTERACTION & HAPPY PATH: create
    // ---------------------------------------------------------
    it('create: harus memanggil apiClient.post beserta payload body', async () => {
        const payload = { nama_satuan_kerja: 'Bidang Baru' };
        const mockResponse = { id: 2, ...payload };
        
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.create(payload);

        // [Interaction] Pastikan payload tidak hilang di tengah jalan
        expect(apiClient.post).toHaveBeenCalledWith('/satker', payload);
        expect(result).toEqual(mockResponse);
    });

    // ---------------------------------------------------------
    // 4. INTERACTION & HAPPY PATH: update
    // ---------------------------------------------------------
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        const payload = { nama_satuan_kerja: 'Bidang Update' };
        const mockResponse = { id: 3, ...payload };
        
        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await satkerService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/satker/3', payload);
        expect(result).toEqual(mockResponse);
    });

    // ---------------------------------------------------------
    // 5. NEGATIVE PATH: delete
    // ---------------------------------------------------------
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