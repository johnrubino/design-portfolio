import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const DOC = JSON.parse(readFileSync(new URL('../api/_lib/deep/fowa.json', import.meta.url), 'utf8'));
const PATH = '/future-of-wealth-advisory';

test('the FoWA trailer follows the eight-part template, with nothing private in the page', async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator('h1')).toHaveText('Future of Wealth Advisory');
  await expect(page).toHaveTitle(/^Future of Wealth Advisory · John Rubino/);
  await expect(page.locator('main h2.case-h')).toHaveText([
    'The problem', 'The design', 'My role', 'What we learned, and what I did about it',
    'Trade-offs', 'Outcome', 'From a modal to the collapsing stepper', 'What I’d do next', 'The full case study',
  ]);
  // The bar keeps Home's tab: the case study sits under Work on Home.
  await expect(page.locator('.bar-thumb')).toBeVisible();
  for (const img of await page.locator('.case-fig img').all()) {
    expect(await img.getAttribute('width')).toBeTruthy();
    expect(await img.getAttribute('src')).toMatch(/\.webp$/);
  }
  // The deep dive's words and any client firm names are not in the public page.
  const html = await page.locator('main').innerHTML();
  expect(html).not.toContain(DOC.blocks.find((b: { type: string }) => b.type === 'p').segs[0].t.slice(0, 60));
  for (const firm of ['Ameriprise', 'Davenport', 'Captrust', 'First Command']) expect(html).not.toContain(firm);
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
