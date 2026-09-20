import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient } from './client'; 

// ==========================================
// MOCKING GLOBAL OBJECTS (Behavioral Testing)
// ==========================================
const mockFetch = vi.fn();
const mockLocalStorage = {
    getItem: vi.fn(),
};

describe('API Client Unit Tests', () => {
    
    // [PERBAIKAN]: Pasang ulang semua Mocks SEBELUM setiap tes berjalan
    beforeEach(() => {
        vi.clearAllMocks();
        
        // Memalsukan fungsi bawaan browser
        vi.stubGlobal('fetch', mockFetch);
        vi.stubGlobal('localStorage', mockLocalStorage);
        
        // Memalsukan objek window beserta properti fetch di dalamnya
        vi.stubGlobal('window', {
            fetch: mockFetch
        });
    });

    // Bersihkan semua Mocks SESUDAH setiap tes selesai
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    // ---------------------------------------------------------
    // 1. HAPPY PATH & BEHAVIORAL TESTING (Header & URL)
    // ---------------------------------------------------------
    it('harus melakukan GET request dengan header default yang benar (Happy Path)', async () => {
        // Skenario: Backend membalas dengan sukses
        const mockResponse = {
            ok: true,
            json: async () => ({ message: 'Sukses', data: { id: 1, nama: 'Test' } })
        };
        mockFetch.mockResolvedValueOnce(mockResponse);
        mockLocalStorage.getItem.mockReturnValue(null); // Tidak ada token

        const result = await apiClient.get('/satker');

        // [Behavioral] Memastikan fetch dipanggil 1 kali
        expect(mockFetch).toHaveBeenCalledTimes(1);
        
        // [Behavioral] Memastikan argumen yang dikirim ke fetch sudah benar
        const [url, config] = mockFetch.mock.calls[0];
        expect(url).toContain('/satker');
        expect(config.method).toBe('GET');
        
        // Memastikan header default terpasang
        expect(config.headers.get('Content-Type')).toBe('application/json');
        
        // [Happy Path] Memastikan fungsi mengembalikan 'data' dari ApiResponse
        expect(result).toEqual({ id: 1, nama: 'Test' });
    });

    // ---------------------------------------------------------
    // 2. INTERACTION TESTING (Authorization Token)
    // ---------------------------------------------------------
    it('harus menyisipkan Bearer token jika token tersedia di localStorage', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ data: [] })
        });
        
        // Skenario: User sudah login, ada token di localStorage
        mockLocalStorage.getItem.mockReturnValue('super-secret-token');

        await apiClient.get('/secure-data');

        // [Interaction] Memastikan localStorage.getItem dipanggil
        expect(mockLocalStorage.getItem).toHaveBeenCalledWith('access_token');

        // [Interaction] Memastikan header Authorization terisi
        const config = mockFetch.mock.calls[0][1];
        expect(config.headers.get('Authorization')).toBe('Bearer super-secret-token');
    });

    // ---------------------------------------------------------
    // 3. INTERACTION TESTING (customFetch Injection)
    // ---------------------------------------------------------
    it('harus menggunakan customFetch bawaan SvelteKit jika disisipkan', async () => {
        const svelteKitFetch = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ data: 'ok' })
        });

        // Kita menyisipkan customFetch sebagai parameter
        await apiClient.get('/test', { customFetch: svelteKitFetch });

        // [Interaction] Memastikan window.fetch TIDAK dipanggil sama sekali (0 kali)
        expect(mockFetch).not.toHaveBeenCalled();
        
        // [Interaction] Memastikan customFetch SvelteKit yang dipanggil (1 kali)
        expect(svelteKitFetch).toHaveBeenCalledTimes(1);
    });

    // ---------------------------------------------------------
    // 4. NEGATIVE PATH (Backend Error 400/500)
    // ---------------------------------------------------------
    it('harus melempar error (Exception) jika response backend tidak ok (!response.ok)', async () => {
        // Skenario: Backend menolak request (misal 400 Bad Request)
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 400,
            json: async () => ({ message: 'Data tidak valid', data: null })
        });

        // [Negative Path] Memastikan fungsi melempar Error dengan pesan dari backend
        await expect(apiClient.post('/satker', { nama: '' })).rejects.toThrow('Data tidak valid');
    });

    // ---------------------------------------------------------
    // 5. EDGE CASE (Network Failure)
    // ---------------------------------------------------------
    it('harus melempar error jika terjadi kegagalan jaringan (Network Error)', async () => {
        // Skenario: Internet putus atau server mati total
        mockFetch.mockRejectedValueOnce(new Error('Network Error'));

        // [Edge Case] Fetch akan gagal sebelum sempat memproses JSON
        await expect(apiClient.get('/satker')).rejects.toThrow('Network Error');
    });
});