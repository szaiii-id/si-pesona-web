import type { ApiResponse } from '../types';
import { getToken } from '../stores/authStore';

// ==========================================
// KONFIGURASI
// ==========================================
// Normalisasi BASE_URL: hapus trailing slash untuk mencegah double slash.
// Contoh: "http://localhost:8080/" + "/satker" → "http://localhost:8080/satker"
const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// ==========================================
// TIPE
// ==========================================
export interface ApiClientOptions extends RequestInit {
    customFetch?: typeof fetch;
}

// ==========================================
// HELPER: PILIH FETCHER
// ==========================================
// Prioritas: customFetch (SSR SvelteKit) > window.fetch (browser) > fetch (Node)
function resolveFetcher(customFetch?: typeof fetch): typeof fetch {
    if (customFetch) return customFetch;
    if (typeof window !== 'undefined') return window.fetch.bind(window);
    return fetch;
}

// ==========================================
// HELPER: BUILD HEADERS
// ==========================================
function buildHeaders(options: ApiClientOptions): Headers {
    const headers = new Headers(options.headers);

    // Accept selalu ada — beri tahu server bahwa kita mau JSON
    headers.set('Accept', 'application/json');

    // Content-Type HANYA di-set kalau ada body (POST, PUT, PATCH).
    // Untuk GET & DELETE tanpa body, Content-Type memicu CORS preflight
    // yang tidak perlu (nambah 1 round-trip OPTIONS request).
    if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    // Auto-attach JWT dari authStore (single source of truth).
    // getToken() return null saat SSR, jadi aman.
    const token = getToken();
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
}

// ==========================================
// HELPER: PARSE RESPONSE
// ==========================================
async function parseResponse<T>(response: Response, endpoint: string): Promise<T> {
    // --- 204 No Content (DELETE sukses tanpa body) ---
    if (response.status === 204) {
        return undefined as T;
    }

    // --- Deteksi HTML response (SSR fallback / endpoint salah) ---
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

    // --- Parse JSON dengan try/catch ---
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
}

// ==========================================
// FETCH CLIENT (CORE)
// ==========================================
async function fetchClient<T>(
    endpoint: string,
    options: ApiClientOptions = {}
): Promise<T> {
    const { customFetch, ...fetchOptions } = options;
    const fetcher = resolveFetcher(customFetch);
    const headers = buildHeaders(options);

    const config: RequestInit = {
        ...fetchOptions,
        headers,
    };

    try {
        const response = await fetcher(`${BASE_URL}${endpoint}`, config);
        return await parseResponse<T>(response, endpoint);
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
// EXPORT API CLIENT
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