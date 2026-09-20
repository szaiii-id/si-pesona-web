import type { ApiResponse } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || '';

export interface ApiClientOptions extends RequestInit {
    customFetch?: typeof fetch;
}

async function fetchClient<T>(endpoint: string, options: ApiClientOptions = {}): Promise<T> {
    const { customFetch, ...fetchOptions } = options;
    
    const fetcher = customFetch || (typeof window !== 'undefined' ? window.fetch : fetch);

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
        const response = await fetcher(`${BASE_URL}${endpoint}`, config);
        
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('text/html')) {
            throw new Error(`Server merespon dengan HTML (Status ${response.status}). Endpoint API mungkin tidak aktif atau salah URL.`);
        }

        const result: ApiResponse<T> = await response.json();

        if (!response.ok) {
            throw new Error(result.message || `HTTP Error: ${response.status}`);
        }

        return result.data as T;
        
    } catch (error: any) {
        if (typeof window !== 'undefined') {
            console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, error.message);
        }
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