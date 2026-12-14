import { expect, test } from '@playwright/test';

test('catalog uses active Sanity categories and product detail links', async ({ page }) => {
  await page.goto('/produk');
  await expect(page.getByRole('button', { name: 'Kategori Tuna' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Lihat detail Tuna/i })).toHaveAttribute('href', '/produk/tuna');
  await expect(page.getByText(/Contoh katalog/i)).toHaveCount(0);
});

test('category controls filter products accessibly', async ({ page }) => {
  await page.goto('/produk');
  const tunaButton = page.getByRole('button', { name: 'Kategori Tuna' });
  await tunaButton.click();
  await expect(tunaButton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-product-filter-item][data-product-category="tuna"]')).toBeVisible();
  await expect(page.locator('[data-product-filter-item][data-product-category="ikan-dasar"]:visible')).toHaveCount(0);
});

test('catalog cards show product names and detail links', async ({ page }) => {
  await page.goto('/produk');
  await expect(page.locator('.product-card__excerpt')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Tuna', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Lihat detail Tuna' })).toHaveAttribute('href', '/produk/tuna');
});

test('a buyer can open a catalog product by clicking its photo', async ({ page }) => {
  await page.goto('/produk');
  await page.locator('.product-card[data-product-slug="tuna"] img').click();
  await expect(page).toHaveURL(/\/produk\/tuna\/?$/);
});
