import { test, expect } from '@playwright/test';

test('Halaman utama SI-PESONA dapat diakses', async ({ page }) => {
    await page.goto('/');

    // Memastikan elemen heading h1 dengan teks "SI-PESONA" benar-benar muncul
    await expect(page.locator('h1', { hasText: 'SI-PESONA' })).toBeVisible();
});
