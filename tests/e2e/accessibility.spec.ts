import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { withNews } from './news-paths';

for (const path of withNews(['/', '/produk', '/produk/tuna', '/berita', '/berita/test-berita', '/mutu-proses', '/tentang-kami', '/hubungi-kami', '/en/', '/en/quality-process', '/en/about', '/en/contact', '/en/products', '/en/products/tuna', '/en/news', '/en/news/test-berita'])) {
  test(`${path} has no serious accessibility violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    const serious = results.violations.filter(
      ({ impact }) => impact === 'serious' || impact === 'critical',
    );
    expect(serious).toEqual([]);
  });
}
