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

    // ---------------------------------------------------------
    // 1. INTERACTION & HAPPY PATH: getAll
    // ---------------------------------------------------------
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

    // ---------------------------------------------------------
    // 2. INTERACTION & HAPPY PATH: getById
    // ---------------------------------------------------------
    it('getById: harus memanggil apiClient.get dengan ID yang disisipkan di URL', async () => {
        const mockData = { id: 99, nama_jenis: 'JFT' };
        vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

        const result = await jenisService.getById(99);

        // [Interaction] Pastikan string ID disisipkan ke endpoint dengan benar
        expect(apiClient.get).toHaveBeenCalledWith('/jenis/99', { customFetch: undefined });
        expect(result).toEqual(mockData);
    });

    // ---------------------------------------------------------
    // 3. INTERACTION & HAPPY PATH: create
    // ---------------------------------------------------------
    it('create: harus memanggil apiClient.post beserta payload body', async () => {
        const payload = { nama_jenis: 'JFU' };
        const mockResponse = { id: 2, ...payload };
        
        vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

        const result = await jenisService.create(payload);

        // [Interaction] Pastikan payload tidak hilang di tengah jalan
        expect(apiClient.post).toHaveBeenCalledWith('/jenis', payload);
        expect(result).toEqual(mockResponse);
    });

    // ---------------------------------------------------------
    // 4. INTERACTION & HAPPY PATH: update
    // ---------------------------------------------------------
    it('update: harus memanggil apiClient.put beserta ID dan payload body', async () => {
        const payload = { nama_jenis: 'PPPK' };
        const mockResponse = { id: 3, ...payload };
        
        vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

        const result = await jenisService.update(3, payload);

        expect(apiClient.put).toHaveBeenCalledWith('/jenis/3', payload);
        expect(result).toEqual(mockResponse);
    });

    // ---------------------------------------------------------
    // 5. NEGATIVE PATH: delete
    // ---------------------------------------------------------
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