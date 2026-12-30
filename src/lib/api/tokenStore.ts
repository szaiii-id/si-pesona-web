const REFRESH_KEY = 'si_pesona_refresh_token';
// Sengaja hanya di memori — tidak pernah ditulis ke storage.
let accessToken: string | null = null;
let hydrated = false;

function browserStorage(): Storage | null {
	if (typeof window === 'undefined') return null;
	try {
		return window.sessionStorage;
	} catch {
		return null;
	}
}

function hydrate(): void {
	if (hydrated) return;
	hydrated = true;
	const storage = browserStorage();
	if (storage) {
		try {
			accessToken = null;
			// refresh token dibaca langsung saat dibutuhkan
			storage.getItem(REFRESH_KEY);
		} catch {
			// storage bisa diblokir (private mode); abaikan
		}
	}
}

export const tokenStore = {
	getAccessToken(): string | null {
		hydrate();
		return accessToken;
	},

	getRefreshToken(): string | null {
		hydrate();
		const storage = browserStorage();
		if (!storage) return null;
		try {
			return storage.getItem(REFRESH_KEY);
		} catch {
			return null;
		}
	},

	setTokens(access: string, refresh?: string): void {
		hydrate();
		accessToken = access;
		if (refresh !== undefined) {
			const storage = browserStorage();
			if (storage) {
				try {
					storage.setItem(REFRESH_KEY, refresh);
				} catch {
					// abaikan kegagalan storage
				}
			}
		}
	},

	setAccessToken(access: string | null): void {
		hydrate();
		accessToken = access;
	},

	clear(): void {
		accessToken = null;
		const storage = browserStorage();
		if (storage) {
			try {
				storage.removeItem(REFRESH_KEY);
			} catch {
				// abaikan
			}
		}
	},

	/** Hanya untuk test. */
	_resetForTest(): void {
		accessToken = null;
		hydrated = false;
		const storage = browserStorage();
		if (storage) {
			try {
				storage.removeItem(REFRESH_KEY);
			} catch {
				// ignore
			}
		}
	}
};
