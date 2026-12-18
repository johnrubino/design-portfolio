import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const DOC = JSON.parse(readFileSync(new URL('../api/_lib/deep/fowa.json', import.meta.url), 'utf8'));
const PATH = '/future-of-wealth-advisory';

test('the FoWA preview follows the hiring link: same sections and side nav, a passage of each, nothing private', async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator('h1')).toHaveText('Future of Wealth Advisory');
  await expect(page).toHaveTitle(/^Future of Wealth Advisory · John Rubino/);
  // The side nav names the hiring link's sections, in its order.
  await expect(page.locator('.case-rail a')).toHaveText([
    /Overview/, /NAO Discovery/, /NAO Exploration/, /NAO Design/, /AM Discovery/, /AM Design/,
    /Common Thread/, /Outcomes/, /Reflection/, /Full case study/,
  ]);
  const headings = DOC.blocks.filter((b: { type: string }) => b.type === 'h2').map((b: { text: string }) => b.text);
  await expect(page.locator('.case-sec > h2')).toHaveText([DOC.title, ...headings]);
  // Each preview passage is the hiring link's own words.
  const words = new Set(DOC.blocks.filter((b: { type: string }) => b.type === 'p').map((b: { segs: { t: string }[] }) => b.segs.map((x) => x.t).join('')));
  const shown = await page.locator('.case-sec > p.page-body').allTextContents();
  expect(shown.length).toBeGreaterThan(10);
  for (const p of shown) expect(words.has(p), p.slice(0, 60)).toBe(true);
  // It is a preview: most of the study is held back.
  expect(shown.length).toBeLessThan(words.size / 2);
  await expect(page.locator('.case-more')).toHaveCount(8);
  for (const img of await page.locator('.case-fig img').all()) {
    expect(await img.getAttribute('width')).toBeTruthy();
    expect(await img.getAttribute('src')).toMatch(/\.webp$/);
  }
  // No client firm names, and no paths to the full study's images.
  const html = await page.locator('main').innerHTML();
  for (const firm of ['Ameriprise', 'Davenport', 'Captrust', 'First Command', 'NYLife', 'Treasure Valley']) expect(html).not.toContain(firm);
  expect(html).not.toContain('api/case');
  expect(html).not.toContain('TODO');
});

test('the full case study opens with the password, and stays open on return', async ({ page }) => {
  let signedIn = false;
  await page.route('**/api/case**', (route) => {
    const req = route.request();
    if (req.method() === 'POST') {
      if (req.postDataJSON().password === 'right') { signedIn = true; return route.fulfill({ json: DOC }); }
      return route.fulfill({ status: 401, json: { error: 'wrong password' } });
    }
    if (new URL(req.url()).searchParams.get('img')) return route.fulfill({ status: 404 });
    return signedIn ? route.fulfill({ json: DOC }) : route.fulfill({ status: 401, json: {} });
  });
  await page.goto(PATH);
  const field = page.getByLabel('Password');
  await field.fill('wrong');
  await page.getByRole('button', { name: 'Open the full study' }).click();
  await expect(page.getByRole('alert')).toHaveText(/didn’t work/);
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await field.fill('right');
  await field.press('Enter');
  await expect(page.locator('#deep-fowa')).toHaveText(DOC.title);
  await expect(page.locator('#deep-fowa')).toBeFocused();
  await expect(page.locator('.deep-body > *')).toHaveCount(DOC.blocks.length);
  // The full study takes the preview's place.
  await expect(page.locator('.case-rail, .case-more')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#deep-fowa')).toHaveText(DOC.title);
  await expect(page.getByLabel('Password')).toHaveCount(0);
});

test('the Work card opens the trailer, and All work goes back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Read the case study/ }).click();
  await expect(page).toHaveURL(new RegExp(PATH + '$'));
  await expect(page.locator('h1')).toHaveText('Future of Wealth Advisory');
  await page.getByRole('link', { name: '← All work' }).click();
  await expect(page).toHaveURL(/\/$/);
});
