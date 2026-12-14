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
    await page.getByRole('heading',{name:title}).scrollIntoViewIfNeeded();
    await page.getByRole('button',{name:'Bitung',exact:true}).click();
    await expect(page.locator('#locations-title-bitung')).toBeVisible();
    const meeting = page.locator('[data-whatsapp-source="home-final"]');
    await meeting.scrollIntoViewIfNeeded();
    await expect(meeting).toHaveAttribute('href',/wa\.me/);
    await page.keyboard.press('End');
    await expect(page.locator('footer')).toBeInViewport();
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
