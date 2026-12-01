import { existsSync, readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openApp, watchErrors } from './helpers';

// The company's logo: shown as supplied, at its own proportions, on a light surface (a white plate where the
// surface is dark or maroon); the emblem alone in small places; the prototype capsule always beside it.
// The artwork comes with the data pack. Without it the app shows its own mark, and these tests check that instead.

interface Art {
  src: string;
  width: number;
  height: number;
}
const file = 'src/data/generated/brand.json';
const pack: { logo: Art | null; symbol: Art | null; favicon: string | null } = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { logo: null, symbol: null, favicon: null };

const WHITE = 'rgb(255, 255, 255)';
const CLEAR = 'rgba(0, 0, 0, 0)';

/** The image is the artwork itself, loaded, undistorted, and painted with nothing over it. */
async function expectArtwork(image: Locator, art: Art): Promise<void> {
  await expect(image).toBeVisible();
  const seen = await image.evaluate((img: HTMLImageElement) => {
    const style = getComputedStyle(img);
    const box = img.getBoundingClientRect();
    return { src: img.currentSrc || img.src, natural: img.naturalWidth, width: box.width, height: box.height, filter: style.filter, opacity: style.opacity, blend: style.mixBlendMode };
  });
  expect(seen.src).toBe(art.src);
  expect(seen.natural).toBeGreaterThan(0);
  expect(Math.abs(seen.width / seen.height - art.width / art.height)).toBeLessThan(0.02);
  expect(seen).toMatchObject({ filter: 'none', opacity: '1', blend: 'normal' });
}

const plateOf = (image: Locator) => image.locator('xpath=..').evaluate((plate) => getComputedStyle(plate).backgroundColor);
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('with the company’s artwork in the data pack', () => {
  test.skip(pack.logo === null || pack.symbol === null, 'this data pack carries no artwork');
  const logo = pack.logo as Art;
  const symbol = pack.symbol as Art;

  for (const lang of ['ar', 'en'] as const) {
    test(`the welcome screen carries the whole logo on a white plate, beside the prototype capsule (${lang})`, async ({ page }) => {
      const errors = watchErrors(page);
      await openApp(page, { route: '/welcome', demo: 'guest', lang });
      const image = page.getByRole('img', { name: lang === 'ar' ? 'مناطق' : 'Manateq', exact: true });
      await expectArtwork(image, logo);
      // The tile is maroon: the logo keeps its own colours on a white plate.
      expect(await plateOf(image)).toBe(WHITE);
      // Tall enough for the wordmarks to be read.
      expect((await image.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(72);
      await expect(page.getByText(lang === 'ar' ? 'نسخة تجريبية' : 'Prototype', { exact: true }).first()).toBeVisible();
      await expect(page.getByText(lang === 'ar' ? 'مناطق ون' : 'Manateq One', { exact: true }).first()).toBeVisible();
      // The same screen says outright that this is not the company's own service.
      await expect(page.getByText(lang === 'ar' ? /وليست الخدمة الرسمية لشركة مناطق/ : /not Manateq’s official service/)).toHaveCount(1);
      expect(await sideways(page)).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });
  }

  test('Home on a phone has the emblem in its bar: free on the light bar, on a white plate in the dark', async ({ page }) => {
    const errors = watchErrors(page);
    await openApp(page, { route: '/', lang: 'ar' });
    const emblem = page.locator('header [data-logo="symbol"] img');
    await expect(emblem).toHaveCount(1);
    await expectArtwork(emblem, symbol);
    expect(await plateOf(emblem)).toBe(CLEAR);
    await openApp(page, { route: '/', lang: 'ar', theme: 'dark' });
    await expectArtwork(emblem, symbol);
    expect(await plateOf(emblem)).toBe(WHITE);
    expect(errors).toEqual([]);
  });

  for (const lang of ['ar', 'en'] as const) {
    test(`on the narrowest phone the emblem gives way to the page name once it joins the bar (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      const errors = watchErrors(page);
      await openApp(page, { route: '/', lang, text: 3 });
      const emblem = page.locator('header [data-logo="symbol"] img');
      const name = page.locator('header').getByText(lang === 'ar' ? 'الرئيسية' : 'Home', { exact: true });
      await expect(emblem).toBeVisible();
      // Scroll until the large greeting has left and the bar carries the page name.
      await page.mouse.wheel(0, 600);
      await expect(name).toHaveCSS('opacity', '1');
      await expect(emblem).toBeHidden();
      // The name is whole: nothing of it is cut off.
      expect(await name.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
      // Back at the top the emblem returns.
      await page.mouse.wheel(0, -2000);
      await expect(emblem).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });
  }

  test('About shows the whole logo: free on its light tile, on a white plate in the dark', async ({ page }) => {
    const errors = watchErrors(page);
    await openApp(page, { route: '/account/about', lang: 'en' });
    const image = page.getByRole('main').getByRole('img', { name: 'Manateq', exact: true });
    await expectArtwork(image, logo);
    expect(await plateOf(image)).toBe(CLEAR);
    await openApp(page, { route: '/account/about', lang: 'en', theme: 'dark' });
    await expectArtwork(image, logo);
    expect(await plateOf(image)).toBe(WHITE);
    expect(errors).toEqual([]);
  });

  test('the built page’s browser icon is the emblem', async ({ page }) => {
    await openApp(page, { route: '/' });
    const href = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(href).toBe(pack.favicon);
  });
});

test.describe('on a wide screen', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test('the global bar carries the emblem on a white plate, once, with the product’s name and the capsule', async ({ page }) => {
    test.skip(pack.symbol === null, 'this data pack carries no artwork');
    const errors = watchErrors(page);
    await openApp(page, { route: '/', lang: 'en' });
    const nav = page.getByRole('navigation').first();
    const emblem = nav.locator('[data-logo="symbol"] img');
    await expectArtwork(emblem, pack.symbol as Art);
    expect(await plateOf(emblem)).toBe(WHITE);
    await expect(nav.getByText('Manateq One', { exact: true })).toBeVisible();
    await expect(nav.getByText('Prototype', { exact: true })).toBeVisible();
    // The screen's own bar does not repeat it here.
    await expect(page.locator('header [data-logo="symbol"] img')).toBeHidden();
    expect(errors).toEqual([]);
  });
});

test('without artwork the app shows its own mark and nothing is broken', async ({ page }) => {
  test.skip(pack.logo !== null, 'this data pack carries the artwork');
  const errors = watchErrors(page);
  await openApp(page, { route: '/welcome', demo: 'guest', lang: 'en' });
  await expect(page.locator('[data-logo]')).toHaveCount(0);
  await expect(page.getByText('Manateq One', { exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});
