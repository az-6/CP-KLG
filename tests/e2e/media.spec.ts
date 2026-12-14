import { expect, test } from '@playwright/test';
import { features } from '../../src/config/features';
import { newsEnabled } from './news-paths';

test.describe('featured homepage product', () => {
  test.skip(features.heroVideo || features.heroPhotos, 'Alternate hero media enabled');

  test('shows a single Tuna Loin Fresh and offers the catalog when its record is unavailable', async ({page}) => {
    await page.goto('/en/');
    const product = page.getByRole('link',{name:'Tuna Loin Fresh',exact:true});
    await expect(product).toBeInViewport();
    await expect(product).toHaveAttribute('href','/en/products');
    await expect(page.locator('.featured img')).toHaveCount(1);
    expect(await product.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  });

  test('keeps the title, product and meeting action in the first phone viewport', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto('/');
    await expect(page.locator('main h1')).toBeInViewport();
    await expect(page.locator('[data-whatsapp-source="hero"]')).toBeInViewport({ratio:1});
    await expect(page.locator('.featured img')).toBeInViewport({ratio:1});
  });
});

test.describe('home hero video', () => {
  // Halaman uji fixture: Beranda dengan Hero Beranda berisi dua versi video.
  const page_ = '/uji/beranda-video/';

  test('shows only the wide video on desktop, with no text over it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(page_);
    await expect(page.locator('.hero__media')).toHaveCount(0);
    const wide = page.locator('.hero-video__frame--wide');
    await expect(wide).toBeVisible();
    await expect(page.locator('.hero-video__frame--portrait')).toBeHidden();
    // Judul tetap ada untuk pembaca layar dan mesin pencari, tapi tidak terlihat.
    await expect(page.getByRole('heading', { level: 1 })).toHaveClass(/visually-hidden/);
    const box = await wide.boundingBox();
    expect(box!.width / box!.height).toBeCloseTo(16 / 9, 1);
    await expect.poll(() => wide.locator('video').evaluate((node: HTMLVideoElement) => node.paused)).toBe(false);
  });

  test('shows only the portrait video on a phone, with the meeting button in the first viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(page_);
    await expect(page.locator('.hero-video__frame--portrait')).toBeVisible();
    await expect(page.locator('.hero-video__frame--wide')).toBeHidden();
    await expect(page.locator('[data-whatsapp-source="hero"]')).toBeInViewport({ ratio: 1 });
  });

  test('can be paused, and does not autoplay for reduced motion', async ({ page, browser }) => {
    await page.goto(page_);
    const frame = page.locator('.hero-video__frame--wide');
    const video = frame.locator('video');
    await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(false);
    await frame.getByRole('button', { name: 'Jeda video' }).click();
    await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);

    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const reduced = await context.newPage();
    await reduced.goto(page_);
    await reduced.waitForTimeout(800);
    expect(await reduced.locator('.hero-video__frame--wide video').evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);
    await context.close();
  });

  test('test pages never reach the sitemap', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).not.toContain('/uji/');
  });
});

test.describe('product gallery', () => {
  test('keeps one fixed 4:3 stage for every photo and video', async ({ page }) => {
    await page.goto('/produk/tuna');
    const frames = page.locator('.gallery__frame');
    await expect(frames).toHaveCount(3);
    const boxes = await frames.evaluateAll((nodes) => nodes.map((node) => {
      const { width, height } = node.getBoundingClientRect();
      return { width: Math.round(width), height: Math.round(height) };
    }));
    expect(new Set(boxes.map((box) => `${box.width}x${box.height}`)).size).toBe(1);
    expect(boxes[0].width / boxes[0].height).toBeCloseTo(4 / 3, 1);
  });

  test('thumbnails switch media and the video autoplays only while it is shown', async ({ page }) => {
    await page.goto('/produk/tuna');
    const gallery = page.locator('[data-gallery]');
    const video = gallery.locator('video');
    await expect(video).toHaveAttribute('aria-label', 'Video pengujian tuna loin');
    expect(await video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);

    await gallery.locator('[data-gallery-thumb]').nth(1).click();
    await expect(gallery.locator('[data-gallery-current]')).toHaveText('2');
    await expect(gallery.locator('[data-gallery-thumb]').nth(1)).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(false);
    expect(await video.evaluate((node: HTMLVideoElement) => node.muted)).toBe(true);

    await gallery.getByRole('button', { name: 'Jeda video' }).click();
    await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);

    await gallery.getByRole('button', { name: 'Media berikutnya' }).click();
    await expect(gallery.locator('[data-gallery-current]')).toHaveText('3');
  });

  test('does not autoplay the video when reduced motion is requested', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/produk/tuna');
    const gallery = page.locator('[data-gallery]');
    await gallery.locator('[data-gallery-thumb]').nth(1).click();
    await page.waitForTimeout(800);
    expect(await gallery.locator('video').evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);
    await expect(gallery.getByRole('button', { name: 'Putar video' })).toBeVisible();
    await context.close();
  });
});

test.describe('news switched off', () => {
  test.skip(newsEnabled, 'Berita aktif');

  test('News is gone from the menu, footer, and sitemap', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Berita' })).toHaveCount(0);
    await expect(page.locator('[data-latest-news]')).toHaveCount(0);
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).not.toMatch(/\/berita|\/en\/news/);
  });

  test('old news links lead to the home page', async ({ page }) => {
    await page.goto('/berita');
    await expect(page).toHaveURL(/127\.0\.0\.1:4321\/$/);
    await page.goto('/en/news');
    await expect(page).toHaveURL(/\/en\/$/);
  });
});
