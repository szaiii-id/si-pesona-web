import type { ApiResponse } from '../types';

export const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export interface ApiClientOptions extends RequestInit {
    customFetch?: typeof fetch;
}

function resolveFetcher(customFetch?: typeof fetch): typeof fetch {
    if (customFetch) return customFetch;
    if (typeof window !== 'undefined') return window.fetch.bind(window);
    return fetch;
}

function buildHeaders(options: ApiClientOptions): Headers {
    const headers = new Headers(options.headers);

    headers.set('Accept', 'application/json');

    if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    return headers;
}

async function parseResponse<T>(response: Response): Promise<T> {
    if (response.status === 204) {
        return undefined as T;
    }

    let contentType: string | null = null;
    try {
        contentType = response.headers.get('content-type');
    } catch {
        // SvelteKit throws if header not whitelisted
    }

    if (contentType && contentType.includes('text/html')) {
        throw new Error(
            `Server merespon dengan HTML (Status ${response.status}). ` +
            `Endpoint API mungkin tidak aktif atau salah URL.`
        );
    }

    let result: ApiResponse<T>;
    try {
        result = await response.json();
    } catch {
        throw new Error(
            `Response bukan JSON yang valid (Status ${response.status}).`
        );
    }

    if (!response.ok) {
        throw new Error(result.message || `HTTP Error: ${response.status}`);
    }

    return result.data as T;
}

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
        credentials: 'include',
    };

    try {
        const response = await fetcher(`${BASE_URL}${endpoint}`, config);

        if (response.status === 401) {
            if (typeof window !== 'undefined') {
                const currentPath = window.location.pathname;
                const isLoginPage = currentPath === '/login';
                const isMeEndpoint = endpoint === '/auth/me';

                if (!isLoginPage && !isMeEndpoint) {
                    window.location.href = '/login';
                }
            }
            throw new Error('Sesi berakhir, silakan login ulang');
        }

        return await parseResponse<T>(response);
    } catch (error: unknown) {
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

export const apiClient = {
    get: <T>(endpoint: string, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, { ...options, method: 'GET' }),

    post: <T>(endpoint: string, body?: unknown, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, {
            ...options,
            method: 'POST',
            body: body !== undefined ? JSON.stringify(body) : undefined,
        }),

    put: <T>(endpoint: string, body?: unknown, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, {
            ...options,
            method: 'PUT',
            body: body !== undefined ? JSON.stringify(body) : undefined,
        }),

    patch: <T>(endpoint: string, body?: unknown, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, {
            ...options,
            method: 'PATCH',
            body: body !== undefined ? JSON.stringify(body) : undefined,
        }),

    delete: <T>(endpoint: string, options?: ApiClientOptions) =>
        fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),
};