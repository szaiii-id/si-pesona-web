import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient } from './client';

// ==========================================
// MOCKING DEPENDENCIES
// ==========================================
const mockFetch = vi.fn();

// Helper: Response JSON standar
function jsonResponse<T>(data: T, status = 200, contentType = 'application/json') {
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: {
            get: (key: string) =>
                key.toLowerCase() === 'content-type' ? contentType : null,
        },
        json: async () => ({ message: 'Sukses', data }),
    };
}

describe('API Client Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubGlobal('fetch', mockFetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    // =========================================
    // 1. HAPPY PATH — GET
    // =========================================
    it('GET: harus request dengan header default yang benar', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1, nama: 'Test' }));

        const result = await apiClient.get('/satker');

        expect(mockFetch).toHaveBeenCalledTimes(1);

        const [url, config] = mockFetch.mock.calls[0];
        expect(url).toContain('/satker');
        expect(config.method).toBe('GET');
        expect(config.headers.get('Accept')).toBe('application/json');
        expect(result).toEqual({ id: 1, nama: 'Test' });
    });

    // =========================================
    // 2. HAPPY PATH — POST
    // =========================================
    it('POST: harus mengirim body JSON dan method POST', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await apiClient.post('/satker', { nama: 'Test' });

        const config = mockFetch.mock.calls[0][1];
        expect(config.method).toBe('POST');
        expect(config.body).toBe(JSON.stringify({ nama: 'Test' }));
    });

    // =========================================
    // 3. HAPPY PATH — PUT
    // =========================================
    it('PUT: harus mengirim body JSON dan method PUT', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await apiClient.put('/satker/1', { nama: 'Updated' });

        const config = mockFetch.mock.calls[0][1];
        expect(config.method).toBe('PUT');
        expect(config.body).toBe(JSON.stringify({ nama: 'Updated' }));
    });

    // =========================================
    // 3b. HAPPY PATH — PATCH (BARU)
    // =========================================
    it('PATCH: harus mengirim body JSON dan method PATCH', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1, nip: '123' }));

        await apiClient.patch('/pegawai/1/nip', { nip: '123', alasan: 'Perbaikan' });

        const config = mockFetch.mock.calls[0][1];
        expect(config.method).toBe('PATCH');
        expect(config.body).toBe(
            JSON.stringify({ nip: '123', alasan: 'Perbaikan' })
        );
    });

    it('PATCH: harus set Content-Type karena ada body', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await apiClient.patch('/pegawai/1/nip', { nip: '123' });

        const config = mockFetch.mock.calls[0][1];
        expect(config.headers.get('Content-Type')).toBe('application/json');
    });

    it('PATCH: harus set credentials="include"', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await apiClient.patch('/pegawai/1/nip', { nip: '123' });

        const config = mockFetch.mock.calls[0][1];
        expect(config.credentials).toBe('include');
    });

    it('PATCH: body undefined → tidak set body', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ ok: true }));

        await apiClient.patch('/pegawai/1/nip');

        const config = mockFetch.mock.calls[0][1];
        expect(config.method).toBe('PATCH');
        expect(config.body).toBeUndefined();
    });

    // =========================================
    // 4. HAPPY PATH — DELETE
    // =========================================
    it('DELETE: harus request dengan method DELETE', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse(null));

        await apiClient.delete('/satker/1');

        const config = mockFetch.mock.calls[0][1];
        expect(config.method).toBe('DELETE');
    });

    // =========================================
    // 5. BEHAVIORAL — Content-Type kondisional
    // =========================================
    it('GET: harus TIDAK set Content-Type (cegah CORS preflight)', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await apiClient.get('/satker');

        const config = mockFetch.mock.calls[0][1];
        expect(config.headers.has('Content-Type')).toBe(false);
    });

    it('POST: harus set Content-Type karena ada body', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await apiClient.post('/satker', { nama: 'Test' });

        const config = mockFetch.mock.calls[0][1];
        expect(config.headers.get('Content-Type')).toBe('application/json');
    });

    it('DELETE: harus TIDAK set Content-Type (cegah CORS preflight)', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse(null));

        await apiClient.delete('/satker/1');

        const config = mockFetch.mock.calls[0][1];
        expect(config.headers.has('Content-Type')).toBe(false);
    });

    // =========================================
    // 6. BEHAVIORAL — Credentials (Cookie Auth)
    // =========================================
    // Auth pakai cookie httpOnly, bukan Bearer token.
    // credentials: 'include' → browser otomatis kirim cookie.
    // =========================================
    it('GET: harus set credentials="include" untuk kirim cookie otomatis', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse([]));

        await apiClient.get('/secure-data');

        const config = mockFetch.mock.calls[0][1];
        expect(config.credentials).toBe('include');
    });

    it('POST: harus set credentials="include" untuk kirim cookie otomatis', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await apiClient.post('/satker', { nama: 'Test' });

        const config = mockFetch.mock.calls[0][1];
        expect(config.credentials).toBe('include');
    });

    it('DELETE: harus set credentials="include" untuk kirim cookie otomatis', async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse(null));

        await apiClient.delete('/satker/1');

        const config = mockFetch.mock.calls[0][1];
        expect(config.credentials).toBe('include');
    });

    // =========================================
    // 7. INTERACTION — customFetch Injection
    // =========================================
    it('harus menggunakan customFetch bawaan SvelteKit jika disisipkan', async () => {
        const svelteKitFetch = vi.fn().mockResolvedValue(jsonResponse('ok'));

        await apiClient.get('/test', { customFetch: svelteKitFetch });

        expect(mockFetch).not.toHaveBeenCalled();
        expect(svelteKitFetch).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 8. NEGATIVE PATH — Backend Error 400
    // =========================================
    it('harus melempar error jika response !ok (400)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 400,
            headers: { get: () => 'application/json' },
            json: async () => ({ message: 'Data tidak valid', data: null }),
        });

        await expect(apiClient.post('/satker', { nama: '' })).rejects.toThrow('Data tidak valid');
    });

    // =========================================
    // 9. NEGATIVE PATH — Backend Error 500
    // =========================================
    it('harus melempar error jika response !ok (500)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 500,
            headers: { get: () => 'application/json' },
            json: async () => ({ message: 'Internal Server Error', data: null }),
        });

        await expect(apiClient.get('/satker')).rejects.toThrow('Internal Server Error');
    });

    // =========================================
    // 10. NEGATIVE PATH — Error message fallback
    // =========================================
    it('harus pakai pesan fallback jika backend tidak kirim message', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 500,
            headers: { get: () => 'application/json' },
            json: async () => ({ data: null }),
        });

        await expect(apiClient.get('/satker')).rejects.toThrow(/HTTP Error: 500/);
    });

    // =========================================
    // 11. NEGATIVE PATH — 401 Unauthorized
    // =========================================
    it('harus melempar error "Sesi berakhir" untuk response 401', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 401,
            headers: { get: () => 'application/json' },
            json: async () => ({ message: 'Unauthorized', data: null }),
        });

        await expect(apiClient.get('/secure-data')).rejects.toThrow(/Sesi berakhir/);
    });

    // =========================================
    // 12. EDGE CASE — Network Failure
    // =========================================
    it('harus melempar error jika terjadi kegagalan jaringan', async () => {
        mockFetch.mockRejectedValueOnce(new Error('Network Error'));

        await expect(apiClient.get('/satker')).rejects.toThrow('Network Error');
    });

    // =========================================
    // 13. EDGE CASE — HTML Response (SSR Fallback)
    // =========================================
    it('harus melempar error jika server merespon HTML (bukan JSON)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 200,
            headers: { get: () => 'text/html; charset=utf-8' },
            json: async () => {
                throw new Error('Unexpected token < in JSON');
            },
        });

        await expect(apiClient.get('/satker')).rejects.toThrow(/Server merespon dengan HTML/);
    });

    // =========================================
    // 14. EDGE CASE — content-type header hilang (SSR SvelteKit)
    // =========================================
    it('harus tetap bekerja jika content-type header tidak ada (SSR)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 200,
            headers: { get: () => null },
            json: async () => ({ message: 'Sukses', data: { id: 1 } }),
        });

        const result = await apiClient.get('/satker');
        expect(result).toEqual({ id: 1 });
    });

    // =========================================
    // 15. EDGE CASE — 204 No Content (DELETE sukses)
    // =========================================
    it('harus return undefined untuk response 204 No Content', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 204,
            headers: { get: () => null },
            json: async () => {
                throw new Error('No body');
            },
        });

        const result = await apiClient.delete('/satker/1');
        expect(result).toBeUndefined();
    });

    // =========================================
    // 16. EDGE CASE — Response non-JSON (502 Bad Gateway)
    // =========================================
    it('harus melempar error dengan pesan jelas jika response bukan JSON', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 502,
            headers: { get: () => 'text/html' },
            json: async () => {
                throw new Error('Unexpected token <');
            },
        });

        await expect(apiClient.get('/satker')).rejects.toThrow(/Server merespon dengan HTML/);
    });

    // =========================================
    // 17. EDGE CASE — Response non-JSON tanpa content-type HTML
    // =========================================
    it('harus melempar error jika response.json() gagal (bukan HTML)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => {
                throw new Error('Unexpected end of JSON input');
            },
        });

        await expect(apiClient.get('/satker')).rejects.toThrow(/Response bukan JSON yang valid/);
    });

    // =========================================
    // 18. EDGE CASE — BASE_URL normalisasi (double slash)
    // =========================================
    it('harus normalize BASE_URL untuk cegah double slash', async () => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8080/');

        vi.resetModules();
        const { apiClient: freshApiClient } = await import('./client');

        mockFetch.mockResolvedValueOnce(jsonResponse({ id: 1 }));

        await freshApiClient.get('/satker');

        const [url] = mockFetch.mock.calls[0];
        expect(url).toBe('http://localhost:8080/satker');
        expect(url).not.toContain('//satker');
    });
});