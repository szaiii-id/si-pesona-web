import type { ApiResponse } from '../types';

// Normalisasi BASE_URL: hapus trailing slash untuk mencegah double slash
// Contoh: "http://localhost:8080/" + "/satker" → "http://localhost:8080/satker"
const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export interface ApiClientOptions extends RequestInit {
    customFetch?: typeof fetch;
}

async function fetchClient<T>(endpoint: string, options: ApiClientOptions = {}): Promise<T> {
    const { customFetch, ...fetchOptions } = options;

    // Pilih fetcher: customFetch (SvelteKit SSR) > window.fetch (browser) > fetch (Node)
    const fetcher = customFetch || (typeof window !== 'undefined' ? window.fetch : fetch);

    // ==========================================
    // 1. HEADERS
    // ==========================================
    const headers = new Headers(fetchOptions.headers);

    // Accept selalu ada — memberitahu server bahwa kita mau JSON
    headers.set('Accept', 'application/json');

    // Content-Type HANYA di-set kalau ada body (POST, PUT, PATCH).
    // Untuk GET & DELETE tanpa body, Content-Type memicu CORS preflight
    // yang tidak perlu (nambah 1 round-trip OPTIONS request).
    if (fetchOptions.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    // ==========================================
    // 2. AUTHORIZATION TOKEN (Hanya di Browser)
    // ==========================================
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        try {
            const token = localStorage.getItem('access_token');
            if (token) {
                headers.set('Authorization', `Bearer ${token}`);
            }
        } catch {
            // localStorage tidak bisa diakses (iframe sandbox, private mode lama)
            // — abaikan, request tetap jalan tanpa token
        }
    }

    const config: RequestInit = {
        ...fetchOptions,
        headers,
    };

    // ==========================================
    // 3. FETCH & HANDLE RESPONSE
    // ==========================================
    try {
        const response = await fetcher(`${BASE_URL}${endpoint}`, config);

        // --- Handle 204 No Content (DELETE sukses tanpa body) ---
        if (response.status === 204) {
            return undefined as T;
        }

        // --- Cek content-type HTML (SSR fallback detection) ---
        // Di SvelteKit SSR, header ini hanya tersedia kalau di-whitelist di
        // hooks.server.ts via filterSerializedResponseHeaders.
        let contentType: string | null = null;
        try {
            contentType = response.headers.get('content-type');
        } catch {
            // SvelteKit melempar error kalau header tidak di-whitelist.
            // — abaikan, biarkan response.json() yang handle.
        }

        if (contentType && contentType.includes('text/html')) {
            throw new Error(
                `Server merespon dengan HTML (Status ${response.status}). ` +
                `Endpoint API mungkin tidak aktif atau salah URL.`
            );
        }

        // --- Parse JSON dengan try/catch (untuk response non-JSON) ---
        let result: ApiResponse<T>;
        try {
            result = await response.json();
        } catch {
            throw new Error(
                `Response bukan JSON yang valid (Status ${response.status}). ` +
                `Cek log server untuk detail.`
            );
        }

        // --- Cek status HTTP ---
        if (!response.ok) {
            throw new Error(result.message || `HTTP Error: ${response.status}`);
        }

        return result.data as T;

    } catch (error: unknown) {
        // Log error di browser (bukan SSR) untuk debugging
        const message = error instanceof Error ? error.message : String(error);
        if (typeof window !== 'undefined') {
            console.error(
                `[API Error] ${options.method || 'GET'} ${endpoint}:`,
                message
            );
        }
        throw error;
    }
}

// ==========================================
// 4. EXPORT API CLIENT
// ==========================================
export const apiClient = {
    get: <T>(endpoint: string, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, { ...options, method: 'GET' }),

    post: <T>(endpoint: string, body: unknown, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, {
            ...options,
            method: 'POST',
            body: JSON.stringify(body),
        }),

    put: <T>(endpoint: string, body: unknown, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(body),
        }),

    delete: <T>(endpoint: string, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),
};