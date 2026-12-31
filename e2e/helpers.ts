import { expect, type Page } from '@playwright/test';

// ==========================================
// KONSTANTA — KREDENSIAL E2E
// ==========================================
export const E2E_NIP = '196812251998031004';
export const E2E_PASSWORD = 'sipesona01';
export const E2E_NEW_PASSWORD = E2E_PASSWORD;
export const E2E_ROLE = 'admin';

// ==========================================
// KONSTANTA TIMEOUT
// ==========================================
const TIMEOUT_SHORT = 15_000;
const TIMEOUT_LONG = 30_000;
const LOGIN_MAX_RETRY = 3;

// ==========================================
// HELPER: CLEAR SESSION
// ==========================================
export async function clearSession(page: Page): Promise<void> {
	try {
		await page.context().clearCookies();

		const currentURL = page.url();
		if (currentURL && !currentURL.startsWith('about:')) {
			await page
				.evaluate(() => {
					try {
						localStorage.clear();
						sessionStorage.clear();
					} catch {
						// ignore
					}
				})
				.catch(() => {});
		}

		await page.goto('about:blank').catch(() => {});
	} catch {
		// ignore
	}
}

// ==========================================
// HELPER: LOGIN SEBAGAI ADMIN E2E (WITH RETRY)
// ==========================================
export async function loginAsAdmin(page: Page): Promise<void> {
	let lastError: unknown = null;

	for (let attempt = 1; attempt <= LOGIN_MAX_RETRY; attempt++) {
		try {
			await doLoginAsAdmin(page);
			return;
		} catch (error) {
			lastError = error;

			if (attempt < LOGIN_MAX_RETRY) {
				await clearSession(page).catch(() => {});
				await page.waitForTimeout(1500);
			}
		}
	}

	throw lastError;
}

// ==========================================
// HELPER INTERNAL: DO LOGIN
// ==========================================
async function doLoginAsAdmin(page: Page): Promise<void> {
	await page.goto('/login', { waitUntil: 'domcontentloaded' });

	await expect(page.getByRole('heading', { name: /Masuk ke Akun Anda/i })).toBeVisible({
		timeout: TIMEOUT_SHORT
	});

	const nipInput = page
		.locator('input#nip, input[autocomplete="username"], input[name="nip"]')
		.first();
	await expect(nipInput).toBeVisible({ timeout: TIMEOUT_SHORT });
	await nipInput.click();
	await nipInput.fill('');
	await nipInput.fill(E2E_NIP);
	await nipInput.blur();

	const passwordInput = page.locator('input#password, input[type="password"]').first();
	await expect(passwordInput).toBeVisible({ timeout: TIMEOUT_SHORT });
	await passwordInput.click();
	await passwordInput.fill('');
	await passwordInput.fill(E2E_PASSWORD);
	await passwordInput.blur();

	await page.waitForTimeout(200);

	const btnMasuk = page.getByRole('button', { name: /^Masuk$/i });
	await expect(btnMasuk).toBeEnabled({ timeout: TIMEOUT_LONG });
	const responsePromise = page.waitForResponse(
		(res) => res.url().includes('/auth/login') && res.request().method() === 'POST',
		{ timeout: TIMEOUT_LONG }
	);
	await btnMasuk.click();
	const loginResponse = await responsePromise;
	if (loginResponse.ok()) {
		const body = (await loginResponse.json()) as {
			data?: { access_token?: string };
		};
		if (body.data?.access_token) {
			await page.context().setExtraHTTPHeaders({
				Authorization: `Bearer ${body.data.access_token}`
			});
		}
	}

	await expect(page).toHaveURL(/\/(dashboard|change-password)/, {
		timeout: TIMEOUT_LONG
	});

	await page.waitForTimeout(500);

	if (page.url().includes('/change-password')) {
		await handleChangePassword(page);
	}
}

// ==========================================
// HELPER INTERNAL: HANDLE CHANGE PASSWORD
// ==========================================
async function handleChangePassword(page: Page): Promise<void> {
	console.log('[E2E Login] 🔧 Redirect ke /change-password — ganti password...');

	await expect(
		page.getByRole('heading', { name: /Ganti Password|Ubah Password|Change Password/i })
	).toBeVisible({ timeout: TIMEOUT_LONG });

	const passwordInputs = page.locator('input[type="password"]');
	const count = await passwordInputs.count();

	if (count >= 1) {
		await passwordInputs.nth(0).fill(E2E_PASSWORD);
	}
	if (count >= 2) {
		await passwordInputs.nth(1).fill(E2E_NEW_PASSWORD);
	}
	if (count >= 3) {
		await passwordInputs.nth(2).fill(E2E_NEW_PASSWORD);
	}

	const btnSubmit = page.getByRole('button', {
		name: /Simpan|Ganti|Ubah|Submit|Kirim/i
	});
	await expect(btnSubmit).toBeEnabled({ timeout: TIMEOUT_LONG });
	await btnSubmit.click();

	// Backend mencabut seluruh token; user diarahkan ke login ulang.
	await expect(page).toHaveURL(/\/login/, { timeout: TIMEOUT_LONG });
	await page.waitForTimeout(500);
	await doLoginAsAdmin(page);

	console.log('[E2E Login] ✅ Password berhasil diganti dan login ulang');
}

// ==========================================
// HELPER: LOGOUT
// ==========================================
export async function logout(page: Page): Promise<void> {
	const btnKeluar = page.getByRole('button', { name: /Keluar/i });
	await expect(btnKeluar).toBeVisible({ timeout: 10_000 });
	await btnKeluar.click({ force: true });

	await expect(page.getByText('Keluar dari Aplikasi')).toBeVisible({
		timeout: 10_000
	});

	const btnKonfirmasi = page.getByRole('button', {
		name: /^(Ya|OK|Lanjut|Konfirmasi)/i
	});
	await expect(btnKonfirmasi).toBeVisible({ timeout: 5_000 });
	await btnKonfirmasi.click({ force: true });

	await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
}

// ==========================================
// HELPER: CLEANUP DATA E2E (API-BASED)
// ==========================================
/**
 * Cleanup data E2E via API langsung.
 *
 * Response GET /api/v1/pegawai (dari response.JSON):
 *   {
 *     "status": 200,
 *     "message": "...",
 *     "data": {
 *       "data": [ { id, nip, nama, ... } ],
 *       "pagination": { page, limit, total }
 *     }
 *   }
 *
 * Jadi array pegawai ada di `body.data.data`.
 */
export async function cleanupE2EData(page: Page): Promise<void> {
	const MAX_ROUNDS = 5;

	try {
		for (let round = 0; round < MAX_ROUNDS; round++) {
			const listRes = await page.request.get('/api/v1/pegawai?limit=1000');
			if (!listRes.ok()) {
				console.warn(`[E2E Cleanup] ⚠️  GET /pegawai gagal: HTTP ${listRes.status()}`);
				break;
			}

			const body = await listRes.json();

			// ✅ Struktur: { status, message, data: { data: [...], pagination: {} } }
			const items: any[] = body?.data?.data ?? [];

			if (!Array.isArray(items)) {
				console.warn(
					'[E2E Cleanup] ⚠️  body.data.data bukan array. Response:',
					JSON.stringify(body).slice(0, 300)
				);
				break;
			}

			const e2eItems = items.filter(
				(p: any) => p && typeof p.nama === 'string' && p.nama.includes('[E2E]')
			);

			if (e2eItems.length === 0) {
				console.log('[E2E Cleanup] ✅ Tidak ada data [E2E] — selesai');
				break;
			}

			console.log(`[E2E Cleanup] 🧹 Round ${round + 1}: hapus ${e2eItems.length} pegawai [E2E]...`);

			let deletedCount = 0;
			for (const p of e2eItems) {
				const delRes = await page.request.delete(`/api/v1/pegawai/${p.id}`).catch(() => null);

				if (delRes && delRes.ok()) {
					deletedCount++;
				} else {
					console.warn(
						`[E2E Cleanup] ⚠️  Gagal hapus id=${p.id} (nip=${p.nip}): ` +
							`HTTP ${delRes?.status() ?? 'no-response'}`
					);
				}
			}

			console.log(
				`[E2E Cleanup] ✅ Round ${round + 1}: ${deletedCount}/${e2eItems.length} terhapus`
			);

			if (deletedCount === 0) break;
			if (e2eItems.length < 10) break;
		}
	} catch (err) {
		console.warn('[E2E Cleanup] ⚠️  Error (diabaikan):', err);
	}
}

// ==========================================
// HELPER: PILIH TANGGAL DI DATE-RANGE CALENDAR
// ==========================================
export async function pilihTanggalKalender(page: Page, isoDate: string): Promise<void> {
	const [year, month] = isoDate.split('-').map(Number);
	const monthSelect = page.getByLabel('Pilih bulan');
	if (await monthSelect.isVisible().catch(() => false)) {
		await monthSelect.selectOption(String(month - 1));
		await page.getByLabel('Pilih tahun').selectOption(String(year));
	}
	const cell = page.locator(`[data-date="${isoDate}"]`).first();
	await expect(cell).toBeVisible({ timeout: 15_000 });
	await cell.click();
}

export async function pilihRentangKalender(
	page: Page,
	startDate: string,
	endDate: string
): Promise<void> {
	await pilihTanggalKalender(page, startDate);
	await pilihTanggalKalender(page, endDate);
}
