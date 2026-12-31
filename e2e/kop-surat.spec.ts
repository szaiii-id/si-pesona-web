import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers';

test.describe('E2E: Pengaturan Kop Surat', () => {
	test.beforeEach(async ({ page }) => {
		await loginAsAdmin(page);
		await page.goto('/pengaturan/kop-surat', { waitUntil: 'domcontentloaded' });
		await expect(
			page.getByRole('heading', { name: 'Pengaturan Instansi & Kop Surat' })
		).toBeVisible({
			timeout: 15_000
		});
	});

	test('Halaman menampilkan form identitas dan preview kop', async ({ page }) => {
		await expect(page.locator('#pemprov')).toBeVisible();
		await expect(page.locator('#dinas')).toBeVisible();
		await expect(page.locator('#alamat')).toBeVisible();
		await expect(page.locator('#telepon')).toBeVisible();
		await expect(page.locator('#kota')).toBeVisible();
		await expect(page.locator('#kode_klasifikasi_surat')).toBeVisible();
		await expect(page.locator('#kode_instansi_surat')).toBeVisible();
		await expect(page.locator('#pejabat_atas_jabatan')).toBeVisible();
		await expect(page.locator('#pejabat_atas_nama')).toBeVisible();
		await expect(page.locator('#pejabat_atas_nip')).toBeVisible();
		await expect(page.locator('#formulir_kepada')).toBeVisible();
		await expect(page.locator('#formulir_cq')).toBeVisible();
		await expect(page.locator('#formulir_kota_tujuan')).toBeVisible();
		await expect(page.getByText('Preview Kop')).toBeVisible();
		await expect(page.locator('#logo')).toBeVisible();
	});

	test('Simpan perubahan data kop berhasil lalu dikembalikan', async ({ page }) => {
		const telepon = page.locator('#telepon');
		const original = await telepon.inputValue();
		const updated = original.endsWith('9') ? `${original}0` : `${original}9`;

		await telepon.fill(updated);
		await page.getByRole('button', { name: /Simpan Pengaturan/i }).click();
		await expect(page.getByText(/berhasil disimpan/i)).toBeVisible({
			timeout: 15_000
		});

		await telepon.fill(original);
		await page.getByRole('button', { name: /Simpan Pengaturan/i }).click();
		await expect(page.getByText(/berhasil disimpan/i)).toBeVisible({
			timeout: 15_000
		});
	});
});
