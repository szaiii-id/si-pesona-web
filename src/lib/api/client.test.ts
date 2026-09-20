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

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    // ---------------------------------------------------------
    // 1. HAPPY PATH & BEHAVIORAL TESTING (Header & URL)
    // ---------------------------------------------------------
    it('harus melakukan GET request dengan header default yang benar (Happy Path)', async () => {
        const mockResponse = {
            ok: true,
            status: 200,
            headers: {
                get: (key: string) => (key.toLowerCase() === 'content-type' ? 'application/json' : null)
            },
            json: async () => ({ message: 'Sukses', data: { id: 1, nama: 'Test' } })
        };
        mockFetch.mockResolvedValueOnce(mockResponse);
        mockLocalStorage.getItem.mockReturnValue(null);

        const result = await apiClient.get('/satker');

        expect(mockFetch).toHaveBeenCalledTimes(1);
        
        const [url, config] = mockFetch.mock.calls[0];
        expect(url).toContain('/satker');
        expect(config.method).toBe('GET');
        
        expect(config.headers.get('Content-Type')).toBe('application/json');
        expect(result).toEqual({ id: 1, nama: 'Test' });
    });

    // ---------------------------------------------------------
    // 2. INTERACTION TESTING (Authorization Token)
    // ---------------------------------------------------------
    it('harus menyisipkan Bearer token jika token tersedia di localStorage', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 200,
            headers: {
                get: () => 'application/json'
            },
            json: async () => ({ data: [] })
        });
        
        mockLocalStorage.getItem.mockReturnValue('super-secret-token');

        await apiClient.get('/secure-data');

        expect(mockLocalStorage.getItem).toHaveBeenCalledWith('access_token');

        const config = mockFetch.mock.calls[0][1];
        expect(config.headers.get('Authorization')).toBe('Bearer super-secret-token');
    });

    // ---------------------------------------------------------
    // 3. INTERACTION TESTING (customFetch Injection)
    // ---------------------------------------------------------
    it('harus menggunakan customFetch bawaan SvelteKit jika disisipkan', async () => {
        const svelteKitFetch = vi.fn().mockResolvedValue({
            ok: true,
            status: 200,
            headers: {
                get: () => 'application/json'
            },
            json: async () => ({ data: 'ok' })
        });

        await apiClient.get('/test', { customFetch: svelteKitFetch });

        expect(mockFetch).not.toHaveBeenCalled();
        expect(svelteKitFetch).toHaveBeenCalledTimes(1);
    });

    // ---------------------------------------------------------
    // 4. NEGATIVE PATH (Backend Error 400/500)
    // ---------------------------------------------------------
    it('harus melempar error (Exception) jika response backend tidak ok (!response.ok)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 400,
            headers: {
                get: () => 'application/json'
            },
            json: async () => ({ message: 'Data tidak valid', data: null })
        });

        await expect(apiClient.post('/satker', { nama: '' })).rejects.toThrow('Data tidak valid');
    });

    // ---------------------------------------------------------
    // 5. EDGE CASE (Network Failure)
    // ---------------------------------------------------------
    it('harus melempar error jika terjadi kegagalan jaringan (Network Error)', async () => {
        mockFetch.mockRejectedValueOnce(new Error('Network Error'));

        await expect(apiClient.get('/satker')).rejects.toThrow('Network Error');
    });
});