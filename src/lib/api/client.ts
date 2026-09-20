import type { ApiResponse } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || '';

// 1. Buat tipe baru yang mewarisi RequestInit dan menambahkan customFetch
export interface ApiClientOptions extends RequestInit {
    customFetch?: typeof fetch;
}

async function fetchClient<T>(endpoint: string, options: ApiClientOptions = {}): Promise<T> {
    // 2. Pisahkan customFetch dari opsi lainnya
    const { customFetch, ...fetchOptions } = options;
    
    // 3. Gunakan fetch dari SvelteKit jika ada, jika tidak gunakan bawaan browser
    const fetcher = customFetch || window.fetch;

    const headers = new Headers(fetchOptions.headers);
    if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    headers.set('Accept', 'application/json');

    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('access_token');
        if (token) {
            headers.set('Authorization', `Bearer ${token}`);
        }
    }

    const config: RequestInit = {
        ...fetchOptions,
        headers,
    };

    try {
        // 4. Gunakan fetcher dinamis di sini
        const response = await fetcher(`${BASE_URL}${endpoint}`, config);
        
        const result: ApiResponse<T> = await response.json();

        if (!response.ok) {
            throw new Error(result.message || `HTTP Error: ${response.status}`);
        }

        return result.data as T;
        
    } catch (error: any) {
        console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, error.message);
        throw error;
    }
}

export const apiClient = {
    get: <T>(endpoint: string, options?: ApiClientOptions) => 
        fetchClient<T>(endpoint, { ...options, method: 'GET' }),
        
    post: <T>(endpoint: string, body: unknown, options?: ApiClientOptions) => 
        fetchClient<T>(endpoint, { ...options, method: 'POST', body: JSON.stringify(body) }),
        
    put: <T>(endpoint: string, body: unknown, options?: ApiClientOptions) => 
        fetchClient<T>(endpoint, { ...options, method: 'PUT', body: JSON.stringify(body) }),
        
    delete: <T>(endpoint: string, options?: ApiClientOptions) => 
        fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),
};