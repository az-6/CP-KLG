import { expect, test } from '@playwright/test';

for (const [path, title] of [['/', 'Lokasi Kami'], ['/en/', 'Our Locations']]) {
  test(`continuous underwater journey at ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.site-header, .scene-nav')).toHaveCount(0);
    const product = page.locator('.featured');
    await expect(product).toBeInViewport();
    const position = () => product.evaluate(n => getComputedStyle(n).transform);
    const start = await position();
    const scroll = (y: number) => page.evaluate(y => window.scrollTo({top:y,behavior:'instant'}),y);
    await scroll(115);
    await expect.poll(position).not.toBe(start);
    const halfway = await position();
    await scroll(220);
    await expect.poll(position).not.toBe(halfway);
    expect(await page.evaluate(() => scrollY)).toBe(220);
    await scroll(115);
    await expect.poll(position).toBe(halfway);
    await expect(page.locator('.ocean-window')).toBeInViewport({ratio:.98});
    expect(await page.locator('.resident-school').boundingBox()).toEqual(
      await page.locator('[data-ocean-journey]').boundingBox(),
    );
    await page.getByRole('heading',{name:title}).scrollIntoViewIfNeeded();
    await page.getByRole('button',{name:'Bitung',exact:true}).click();
    await expect(page.locator('#locations-title-bitung')).toBeVisible();
    const meeting = page.locator('[data-whatsapp-source="home-final"]');
    await meeting.scrollIntoViewIfNeeded();
    await expect(meeting).toHaveAttribute('href',/wa\.me/);
    await page.keyboard.press('End');
    const email = page.getByRole('link', { name: 'admin@katalislintasglobal.com' });
    await expect(email).toHaveAttribute('href', 'mailto:admin@katalislintasglobal.com');
    await expect(email).toBeInViewport();
    await expect(page.getByRole('contentinfo')).toHaveCount(0);
  });
}

test('reduced motion and fragment links keep the branch details available', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/en/#locations-title');
  await expect(page.locator('#locations-title')).toBeInViewport();
  await expect(page.locator('.locations')).toHaveCSS('transform','none');
  await expect(page.locator('.featured')).toHaveCSS('transform','none');
  await page.getByRole('button',{name:'Padang',exact:true}).click();
  await expect(page.locator('#locations-title-padang')).toBeVisible();
});

test.describe('mobile underwater journey', () => {
  test.use({ isMobile: true, hasTouch: true });

  for (const [path, width, height] of [['/', 390, 760], ['/en/', 360, 640]] as const) {
    test(`keeps the hero and products in flow while the ocean moves at ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await page.evaluate(async () => { await document.fonts.ready; });

      const language = page.getByRole('link', { name: path === '/' ? /English/ : /Bahasa Indonesia/ });
      await expect(language).toHaveAttribute('href', path === '/' ? '/en/' : '/');
      await expect(language).toBeInViewport();
      await expect(page.locator('.surface__brand a svg, .collection__heading a svg, [data-product-rail] button, .product-card__arrow')).toHaveCount(0);
      const track = page.locator('[data-rail-track]');
      await expect(track).toHaveCSS('display', 'grid');
      await expect(track).toHaveCSS('overflow-x', 'auto');
      const languageBounds = (await language.boundingBox())!;
      const logoBounds = (await page.getByRole('img', { name: 'PT Katalis Lintas Global' }).boundingBox())!;
      expect(languageBounds.x).toBeGreaterThan(logoBounds.x + logoBounds.width);

      const spacing = () => page.evaluate(() => {
        const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const actions = bounds('.showcase__actions');
        const products = bounds('#products-title');
        return {
          logoToIntro: bounds('.showcase h1').top - bounds('.surface__brand img').bottom,
          captionToActions: actions.top - bounds('.featured__caption').bottom,
          actionsToProducts: products.top - actions.bottom,
          productsTop: products.top + scrollY,
          fishLayerTop: bounds('.resident-school').top + scrollY,
        };
      });
      const ocean = page.locator('.seascape img');
      const backgroundPosition = () => ocean.evaluate(img => getComputedStyle(img).transform);
      const initialPosition = await backgroundPosition();
      const initial = await spacing();
      expect.soft(initial.logoToIntro).toBeGreaterThanOrEqual(12);
      expect.soft(initial.logoToIntro).toBeLessThanOrEqual(40);
      expect.soft(initial.captionToActions).toBeGreaterThanOrEqual(16);
      expect.soft(initial.actionsToProducts).toBeLessThanOrEqual(80);

      await page.evaluate(() => scrollTo({ top: 220, behavior: 'instant' }));
      await expect.poll(backgroundPosition).not.toBe(initialPosition);
      const scrolled = await spacing();
      expect.soft(Math.abs(scrolled.actionsToProducts - initial.actionsToProducts)).toBeLessThan(2);
      expect(scrolled.fishLayerTop).toBeCloseTo(initial.fishLayerTop);

      await page.setViewportSize({ width, height: height + 74 });
      expect.soft(Math.abs((await spacing()).productsTop - initial.productsTop)).toBeLessThan(2);
      await expect(page.locator('.ocean-window')).toBeInViewport({ ratio: .98 });

      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await expect.poll(backgroundPosition).toBe(initialPosition);
    });
  }
});

test('data saver keeps the homepage still without blocking product links', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
  });
  await page.goto('/');
  const orbit = page.locator('[data-orbit]');
  await expect(orbit).toHaveAttribute('data-save', '');
  await expect(orbit).not.toHaveAttribute('data-running', '');
  await expect(orbit.locator('img')).toHaveCount(1);
  await expect(orbit.locator('[data-front]')).toHaveAttribute('href', /produk/);
  await expect(page.locator('[data-ocean-journey]')).toHaveAttribute('data-still', '');
  await expect(page.locator('.resident-school')).not.toHaveAttribute('data-model', '');
});
