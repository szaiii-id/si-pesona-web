import { test, expect } from '@playwright/test';

test('Halaman utama SI-PESONA dapat diakses', async ({ page }) => {
    // Membuka URL lokal dari SvelteKit preview (port 4173)
    await page.goto('/');

    // Memastikan judul atau elemen dasar halaman muncul
    await expect(page).toHaveTitle(/.*SI-PESONA.*/);
});