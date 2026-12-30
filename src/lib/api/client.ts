import type { ApiResponse } from '../types';
import { tokenStore } from './tokenStore';

export const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export interface ApiClientOptions extends RequestInit {
	customFetch?: typeof fetch;
	/** Jangan kirim Authorization (dipakai endpoint publik). */
	skipAuth?: boolean;
	/** Jangan coba refresh saat 401. */
	skipRefresh?: boolean;
}

export interface DownloadResult {
	blob: Blob;
	filename: string | null;
}

function resolveFetcher(customFetch?: typeof fetch): typeof fetch {
	if (customFetch) return customFetch;
	if (typeof window !== 'undefined') return window.fetch.bind(window);
	return fetch;
}

function buildHeaders(options: ApiClientOptions, accessToken: string | null): Headers {
	const headers = new Headers(options.headers);
	headers.set('Accept', 'application/json');

	if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
		headers.set('Content-Type', 'application/json');
	}
	if (accessToken && !options.skipAuth) {
		headers.set('Authorization', `Bearer ${accessToken}`);
	}
	return headers;
}

function notifySessionExpired(): void {
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new CustomEvent('si-pesona:session-expired'));
	}
}

async function parseError(response: Response): Promise<string> {
	try {
		const result = (await response.json()) as { message?: string };
		if (result?.message) return result.message;
	} catch {
		// abaikan
	}
	return `HTTP Error: ${response.status}`;
}

async function parseResponse<T>(response: Response): Promise<T> {
	if (response.status === 204) return undefined as T;

	let contentType: string | null = null;
	try {
		contentType = response.headers.get('content-type');
	} catch {
		// SvelteKit dapat melempar untuk header yang tidak di-whitelist.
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
		throw new Error(`Response bukan JSON yang valid (Status ${response.status}).`);
	}

	if (!response.ok) {
		throw new Error(result.message || `HTTP Error: ${response.status}`);
	}
	return result.data as T;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(customFetch?: typeof fetch): Promise<string | null> {
	if (refreshPromise) return refreshPromise;
	const refreshToken = tokenStore.getRefreshToken();
	if (!refreshToken) return null;

	refreshPromise = (async () => {
		const fetcher = resolveFetcher(customFetch);
		try {
			const response = await fetcher(`${BASE_URL}/auth/refresh`, {
				method: 'POST',
				headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
				body: JSON.stringify({ refresh_token: refreshToken })
			});
			if (!response.ok) {
				tokenStore.clear();
				return null;
			}
			const payload = (await response.json()) as ApiResponse<{
				access_token: string;
				refresh_token: string;
			}>;
			const data = payload.data;
			if (!data?.access_token) {
				tokenStore.clear();
				return null;
			}
			tokenStore.setTokens(data.access_token, data.refresh_token);
			return data.access_token;
		} catch {
			tokenStore.clear();
			return null;
		} finally {
			refreshPromise = null;
		}
	})();

	return refreshPromise;
}

async function fetchWithAuth(endpoint: string, options: ApiClientOptions = {}): Promise<Response> {
	const { customFetch, skipAuth, skipRefresh, ...fetchOptions } = options;
	const fetcher = resolveFetcher(customFetch);
	const url = `${BASE_URL}${endpoint}`;

	let response = await fetcher(url, {
		...fetchOptions,
		headers: buildHeaders(options, tokenStore.getAccessToken())
	});

	if (response.status === 401 && !skipAuth && !skipRefresh && tokenStore.getRefreshToken()) {
		const newAccess = await refreshAccessToken(customFetch);
		if (newAccess) {
			response = await fetcher(url, {
				...fetchOptions,
				headers: buildHeaders(options, newAccess)
			});
		}
	}

	if (response.status === 401 && !skipAuth) {
		tokenStore.clear();
		notifySessionExpired();
		throw new Error('Sesi berakhir, silakan login ulang');
	}
	return response;
}

async function fetchClient<T>(endpoint: string, options: ApiClientOptions = {}): Promise<T> {
	try {
		const response = await fetchWithAuth(endpoint, options);
		return await parseResponse<T>(response);
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : String(error);
		if (typeof window !== 'undefined') {
			console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, message);
		}
		throw error;
	}
}

function filenameFromDisposition(disposition: string | null): string | null {
	if (!disposition) return null;
	const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i);
	if (utf8?.[1]) {
		try {
			return decodeURIComponent(utf8[1]);
		} catch {
			// fallback ke filename biasa
		}
	}
	const match = disposition.match(/filename="?([^";]+)"?/i);
	return match?.[1] ?? null;
}

export const apiClient = {
	get: <T>(endpoint: string, options?: ApiClientOptions) =>
		fetchClient<T>(endpoint, { ...options, method: 'GET' }),

	post: <T>(endpoint: string, body?: unknown, options?: ApiClientOptions) =>
		fetchClient<T>(endpoint, {
			...options,
			method: 'POST',
			body: body !== undefined ? JSON.stringify(body) : undefined
		}),

	put: <T>(endpoint: string, body?: unknown, options?: ApiClientOptions) =>
		fetchClient<T>(endpoint, {
			...options,
			method: 'PUT',
			body: body !== undefined ? JSON.stringify(body) : undefined
		}),

	patch: <T>(endpoint: string, body?: unknown, options?: ApiClientOptions) =>
		fetchClient<T>(endpoint, {
			...options,
			method: 'PATCH',
			body: body !== undefined ? JSON.stringify(body) : undefined
		}),

	delete: <T>(endpoint: string, options?: ApiClientOptions) =>
		fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),

	upload: <T>(endpoint: string, formData: FormData, options?: ApiClientOptions) =>
		fetchClient<T>(endpoint, { ...options, method: 'POST', body: formData }),

	uploadPut: <T>(endpoint: string, formData: FormData, options?: ApiClientOptions) =>
		fetchClient<T>(endpoint, { ...options, method: 'PUT', body: formData }),

	async download(endpoint: string, options?: ApiClientOptions): Promise<DownloadResult> {
		const response = await fetchWithAuth(endpoint, { ...options, method: 'GET' });
		if (!response.ok) {
			throw new Error(await parseError(response));
		}
		return {
			blob: await response.blob(),
			filename: filenameFromDisposition(response.headers.get('Content-Disposition'))
		};
	}
};

export function triggerDownload(blob: Blob, filename: string): void {
	const url = window.URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	window.URL.revokeObjectURL(url);
}
