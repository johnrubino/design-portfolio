import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** The Labs, About, Writing and Resume pages (run `npm run build` first). */

const PAGES = [
  { path: '/labs', label: 'Labs', title: 'Labs · John Rubino, product designer' },
  { path: '/about', label: 'About', title: 'About · John Rubino, product designer' },
  { path: '/writing', label: 'Writing', title: 'Writing · John Rubino, product designer' },
  { path: '/resume', label: 'Resume', title: 'Resume · John Rubino, product designer' },
];

async function open(page: Page, path: string, viewport = { width: 1440, height: 900 }) {
  await page.setViewportSize(viewport);
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => {
    const el = document.querySelector('.side-item');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactProps'));
  });
}

for (const p of PAGES) {
  test.describe(p.label, () => {
    test('is its own prerendered page, marked current in the sidebar', async ({ page }) => {
      const res = await page.request.get(p.path);
      const html = await res.text();
      expect(res.status()).toBe(200);
      expect(html).toContain(`data-route="${p.path.slice(1)}"`);
      expect(html).toContain(`<h1 class="page-t"`);
      await open(page, p.path);
      await expect(page).toHaveTitle(p.title);
      await expect(page.locator('h1')).toHaveText(p.label);
      await expect(page.locator('nav.side .side-nav a[aria-current="page"]')).toHaveText(p.label);
      await expect(page.locator('main section').first()).toHaveAttribute('aria-labelledby', /.+/);
    });

    test('case studies in the sidebar lead back to their rows on Home', async ({ page }) => {
      await open(page, p.path);
      await expect(page.locator('nav.side [data-stop="fowa"]')).toHaveAttribute('href', '/#stop-fowa');
    });

    test('all text meets AA contrast', async ({ page }) => {
      await open(page, p.path);
      if (p.path === '/labs') await page.locator('.lab-story').click();
      await page.waitForTimeout(600);
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(results.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
    });

    test('type: only 12/16/22/72px, one typeface, no italics', async ({ page }) => {
      await open(page, p.path);
      if (p.path === '/labs') await page.locator('.lab-story').click();
      const r = await page.evaluate(() => {
        const odd: string[] = []; const fam = new Set<string>(); let italic = 0;
        for (const el of document.body.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (cs.fontStyle !== 'normal') italic++;
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
          fam.add(cs.fontFamily.split(',')[0].replace(/["']/g, '').trim());
          if (!['12px', '16px', '22px', '72px'].includes(cs.fontSize)) odd.push(`${el.nodeName}.${el.getAttribute('class')} ${cs.fontSize}`);
        }
        return { odd, fam: [...fam], italic };
      });
      expect(r.odd).toEqual([]);
      expect(r.fam).toEqual(['Google Sans']);
      expect(r.italic).toBe(0);
    });

    test('phone: no horizontal page scroll', async ({ page }) => {
      await open(page, p.path, { width: 390, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      await expect(page.locator('.strip a[aria-current="page"]')).toHaveText(p.label);
    });
  });
}

test.describe('page content', () => {
  test('About carries the live page copy and its contact links', async ({ page }) => {
    await open(page, '/about');
    await expect(page.locator('.lede')).toHaveText('Hey, I’m John — a product designer who believes the best work starts where clarity runs out.'.replace('’', "'"));
    await expect(page.locator('.about-sec h2')).toHaveCount(6);
    await expect(page.locator('.about-hero .btn')).toHaveText(['LinkedIn', 'Substack', 'Email Me']);
    // "View Work" goes to Home on this site.
    await expect(page.locator('.cta .btn', { hasText: 'View Work' })).toHaveAttribute('href', '/');
  });

  test('Labs lists the three projects and opens the Navori story in place', async ({ page }) => {
    await open(page, '/labs');
    await expect(page.locator('.lab h2')).toHaveText(['Navori', 'Music Maker', 'AI Knowledge Co-op']);
    const toggle = page.locator('.lab-story');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(await page.locator('#story').evaluate((e) => (e as HTMLElement).inert)).toBe(true);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await page.locator('#story').evaluate((e) => (e as HTMLElement).inert)).toBe(false);
    await expect(page.locator('.story h2')).toHaveCount(6);
    await expect(page.locator('.story h2').first()).toHaveText('Designing My Own Agentic Interface');
  });

  test('Writing lists posts that open on Substack', async ({ page }) => {
    await open(page, '/writing');
    const posts = page.locator('.post');
    expect(await posts.count()).toBeGreaterThan(0);
    for (const a of await posts.all()) {
      await expect(a).toHaveAttribute('href', /^https:\/\/johnrubino\.substack\.com/);
      await expect(a).toHaveAttribute('target', '_blank');
    }
  });

  test('Resume links a PDF that is served with the site', async ({ page }) => {
    await open(page, '/resume');
    const pdf = page.locator('.btn-dark', { hasText: 'Download PDF' });
    await expect(pdf).toHaveAttribute('href', '/john-rubino-resume.pdf');
    const res = await page.request.get('/john-rubino-resume.pdf');
    expect(res.status()).toBe(200);
    await expect(page.locator('.role h3')).toHaveText(['BNY Pershing', 'Colllective Design', 'Purple Panda Rentals']);
  });

  test('Home links its About row to the About page, in the same tab', async ({ page }) => {
    await open(page, '/');
    const row = page.locator('#list a.li', { hasText: 'About' });
    await expect(row).toHaveAttribute('href', '/about');
    expect(await row.getAttribute('target')).toBeNull();
  });
});
