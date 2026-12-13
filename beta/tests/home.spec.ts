import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Acceptance checks from the v5 brief (design/v5/CLAUDE_CODE_HANDOFF.md §11, §12).
 * Run `npm run build` first: these run against the production build.
 */

const DESKTOP = { width: 1440, height: 900 };

async function open(page: Page, viewport = DESKTOP) {
  await page.setViewportSize(viewport);
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  // Wait for React to attach, so clicks are handled.
  await page.waitForFunction(() => {
    const el = document.querySelector('.greet');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactProps'));
  });
}

test.describe('paper stack navigation', () => {
  test('the other pages lie behind the front sheet, as links in the Site nav', async ({ page }) => {
    await open(page);
    // The sidebar is gone (John's request): the current page is the front sheet.
    await expect(page.locator('nav.side, .side-tray, .strip')).toHaveCount(0);
    const leaves = page.locator('nav[aria-label="Site"] a.leaf');
    await expect(leaves).toHaveText(['Labs', 'About', 'Writing', 'Resume']);
    expect(await leaves.evaluateAll((els) => els.map((e) => e.getAttribute('href')))).toEqual(['/labs', '/about', '/writing', '/resume']);
    await expect(page.locator('a[href*="johnrubino.design/about"]')).toHaveCount(0);
    await expect(page.locator('.logo')).toHaveAttribute('href', '/');
    // The case-study menu and the Every stop section were removed at John's request.
    await expect(page.locator('[data-stop], #list, .preview')).toHaveCount(0);
  });

  test('hovering the top-right corner folds the sheet back to show the pages beneath', async ({ page }) => {
    await open(page);
    const fold = () => page.locator('.paper').evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--f')));
    expect(await fold()).toBeLessThan(40);
    await expect(page.locator('.leaf-t').first()).toHaveCSS('opacity', '0');
    const c = (await page.locator('.corner').boundingBox())!;
    await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
    await expect.poll(fold).toBeGreaterThan(300);
    await expect(page.locator('.leaf-t').first()).toHaveCSS('opacity', '1');
    // The deepest page sits in the corner tip; clicking it goes there.
    const tip = (await page.locator('.leaf-t').last().boundingBox())!;
    await page.mouse.move(tip.x + tip.width / 2, tip.y + tip.height / 2);
    await page.mouse.click(tip.x + tip.width / 2, tip.y + tip.height / 2);
    await expect(page).toHaveURL(/\/resume$/);
  });

  test('keyboard and touch: the corner is a button, and tabbing to a page opens the fold', async ({ page }) => {
    await open(page);
    const corner = page.locator('button.corner');
    await expect(corner).toHaveAttribute('aria-expanded', 'false');
    await corner.focus();
    await page.keyboard.press('Enter');
    await expect(corner).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(corner).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Tab');
    await expect(page.locator('a.leaf').first()).toBeFocused();
    await expect(page.locator('.leaf-t').first()).toHaveCSS('opacity', '1');
  });

  test('card icons stay in the cards', async ({ page }) => {
    await open(page);
    await expect(page.locator('.now-item .tile img.pi')).toHaveCount(3);
    await expect(page.locator('nav img')).toHaveCount(0);
  });
});

test.describe('depth system', () => {
  test('objects sit in recessed trays', async ({ page }) => {
    await open(page);
    for (const sel of ['.acs']) {
      const inset = await page.locator(sel).first().evaluate((e) => getComputedStyle(e).boxShadow);
      expect(inset, sel).toContain('inset');
    }
  });
});

test.describe('word expansions', () => {
  const word = (page: Page, id: string) => page.locator(`button[aria-controls="xp-${id}"]`);
  const panel = (page: Page, id: string) => page.locator(`#xp-${id}`);
  const isInert = (page: Page, id: string) => panel(page, id).evaluate((el) => (el as HTMLElement).inert);

  test('every word is a button wired to a closed, inert paragraph', async ({ page }) => {
    await open(page);
    const words = page.locator('button.hl');
    // Eight in the intro, plus Wove waiting inside the closed "product designer" paragraph.
    expect(await words.count()).toBe(9);
    for (const w of await words.all()) {
      await expect(w).toHaveAttribute('type', 'button');
      await expect(w).toHaveAttribute('aria-expanded', 'false');
      const id = (await w.getAttribute('aria-controls'))!;
      expect(await page.locator(`#${id}`).evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    }
  });

  test('clicking turns the word into plain text and opens a paragraph under it, for good', async ({ page }) => {
    await open(page);
    await word(page, 'fowa').click();
    // The pill is gone: the words are plain text in the sentence, with no underline.
    await expect(word(page, 'fowa')).toHaveCount(0);
    await expect(page.locator('p.stand')).toContainText('working on wealth advisory,');
    expect(await page.locator('p.stand').evaluate((p) => [...p.querySelectorAll('*')].some((e) => e.textContent === 'wealth advisory'))).toBe(false);

    expect(await isInert(page, 'fowa')).toBe(false);
    await expect(panel(page, 'fowa').locator('.xpp')).toHaveCSS('opacity', '1');
    // Focus moves to the new paragraph, since the button it came from is gone.
    await expect(panel(page, 'fowa').locator('.xpp')).toBeFocused();

    const plain = await panel(page, 'fowa').evaluate((el) =>
      [el, el.firstElementChild!, el.querySelector('p')!].every((n) => {
        const s = getComputedStyle(n);
        return s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.borderTopWidth === '0px' && s.boxShadow === 'none' && s.position === 'static';
      }),
    );
    expect(plain).toBe(true);
    expect(await panel(page, 'fowa').locator('svg, img, button').count()).toBe(0);

    // It sits between the standfirst and the body paragraph, in the same type.
    const order = await page.evaluate(() => {
      const y = (s: string) => document.querySelector(s)!.getBoundingClientRect().top;
      return [y('.stand'), y('#xp-fowa .xpp'), y('p.body')];
    });
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);
    const type = (s: string) => page.locator(s).evaluate((el) => { const c = getComputedStyle(el); return [c.fontSize, c.fontWeight, c.lineHeight, c.color, c.fontFamily]; });
    expect(await type('#xp-fowa .xpp')).toEqual(await type('p.body'));

    // Several open at once, in document order; nothing folds back on Esc.
    await word(page, 'designer').click();
    await page.waitForTimeout(600);
    const stacked = await page.evaluate(() => {
      const y = (s: string) => document.querySelector(s)!.getBoundingClientRect().top;
      return y('#xp-designer .xpp') < y('#xp-fowa .xpp');
    });
    expect(stacked).toBe(true);
    await page.keyboard.press('Escape');
    expect(await isInert(page, 'fowa')).toBe(false);
    expect(await isInert(page, 'designer')).toBe(false);
  });

  test('opened paragraphs can hold more words: Wove opens a second layer', async ({ page }) => {
    await open(page);
    // Wove waits inside the closed paragraph, out of reach until it opens.
    expect(await isInert(page, 'designer')).toBe(true);
    await word(page, 'designer').click();
    expect(await isInert(page, 'designer')).toBe(false);
    await expect(word(page, 'wove')).toBeVisible();
    await word(page, 'wove').click();
    await expect(word(page, 'wove')).toHaveCount(0);
    expect(await isInert(page, 'wove')).toBe(false);
    await expect(panel(page, 'wove').locator('.xpp')).toBeFocused();
  });

  test('keyboard only: Enter and Space open words, and reading carries on from the new paragraph', async ({ page }) => {
    await open(page);
    await word(page, 'designer').focus();
    await expect(word(page, 'designer')).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Enter');
    await expect(panel(page, 'designer').locator('.xpp')).toBeFocused();
    // The next Tab lands on the word inside the paragraph that just opened.
    await page.keyboard.press('Tab');
    await expect(word(page, 'wove')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(word(page, 'wove')).toHaveCount(0);
    await expect(panel(page, 'wove').locator('.xpp')).toBeFocused();
  });

  test('the greeting cycles on each click', async ({ page }) => {
    await open(page);
    const greet = page.locator('.hello button');
    const first = (await greet.innerText()).trim();
    await greet.click();
    const second = (await greet.innerText()).trim();
    expect(second).not.toBe(first);
    for (let n = 0; n < 10; n++) await greet.click();
    expect((await greet.innerText()).trim()).toBeTruthy();
  });

  test('the tools toggle opens its list', async ({ page }) => {
    await open(page);
    const toggle = page.locator('.tools-b');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-controls', 'tools');
    expect(await page.locator('#tools').evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await page.locator('#tools').evaluate((el) => (el as HTMLElement).inert)).toBe(false);
  });

  test('reduced motion: no blur and no animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(panel(page, 'fowa').locator('.xpp')).toHaveCSS('filter', 'none');
    await expect(panel(page, 'fowa')).toHaveCSS('transition-duration', '0s');
    await expect(page.locator('.rv').first()).toHaveCSS('opacity', '1');
    await expect(page.locator('.round').first()).toHaveCSS('transition-duration', '0s');
  });
});

test.describe('typography', () => {
  for (const viewport of [DESKTOP, { width: 390, height: 844 }]) {
    test(`only 12/16/22/72px, one typeface and no italics at ${viewport.width}px`, async ({ page }) => {
      await open(page, viewport);
      // Open everything so hidden paragraphs are measured too.
      const hl = page.locator('.hero-top button.hl');
      while (await hl.count()) await hl.first().click();
      await page.locator('.tools-b').click();

      const report = await page.evaluate(() => {
        const sizes = new Set<string>();
        const families = new Set<string>();
        const italics: string[] = [];
        const odd: string[] = [];
        for (const el of document.body.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          for (const pseudo of [null, '::before', '::after']) {
            if (getComputedStyle(el, pseudo).fontStyle !== 'normal') italics.push(el.nodeName + (pseudo ?? ''));
          }
          const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
          if (!hasText) continue;
          sizes.add(cs.fontSize);
          const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
          families.add(family);
          if (!['12px', '16px', '22px', '72px'].includes(cs.fontSize)) odd.push(`${el.nodeName}.${el.getAttribute('class')} ${cs.fontSize}`);
        }
        return { sizes: [...sizes].sort(), families: [...families].sort(), italics, odd };
      });
      expect(report.odd).toEqual([]);
      expect(report.italics).toEqual([]);
      expect(report.families).toEqual(['Google Sans']);
      expect(report.sizes).toEqual(['12px', '16px', '22px', '72px']);
    });
  }

  test('the web font loads, self-hosted', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    await open(page);
    // The metric-matched fallback is a local() alias, nothing downloaded; it can count as loaded if text draws before the web font arrives.
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')).filter((n) => !n.endsWith(' Fallback')));
    expect([...new Set(loaded)].sort()).toEqual(['Google Sans']);
    expect(requests.filter((u) => !u.startsWith('http://localhost'))).toEqual([]);
  });
});

test.describe('content', () => {
  test('placeholder tags and both slots are present and untouched', async ({ page }) => {
    await open(page);
    // The sign-off slot was removed at John's request.
    await expect(page.locator('.signoff')).toHaveCount(0);
    await expect(page.locator('.ph3')).toHaveText('Placeholder · John to rewrite');
    await expect(page.locator('.pf.slot')).toHaveText('An AI-first vision prototype with four designers. [Project name · link · John to confirm]');
    await expect(page.locator('.tools-p .slot')).toHaveText('[daily stack · John to confirm]');
  });

  test('facts match the brief (§8)', async ({ page }) => {
    await open(page);
    const text = await page.locator('body').evaluate((b) => b.textContent ?? '');
    expect(text).toContain('Sep 29, 2026');
    expect(text).toContain('I’m an advisor to Colllective Design');
    expect(text).not.toMatch(/Col{1,2}ective|Col{4,}ective/);
    expect(text).not.toMatch(/founder of Colllective|co-founder/i);
    expect(text).not.toContain('New Account Opening');
    expect(text).not.toContain('AI-first advisor workspace');
    expect(text).not.toMatch(/\$\s?\d|\d\+?\s+years/i);

    // The legend, the latest-essay card and the Case studies key were removed from the hero at John's request.
    await expect(page.locator('.legend, .dt, .continue')).toHaveCount(0);
  });

  test('3dicons credit is in the head, and images are WebP files with set sizes', async ({ page }) => {
    await open(page);
    const head = await page.evaluate(() => document.head.innerHTML);
    expect(head).toContain('3D icons: 3dicons by Vijay Verma (realvjy), https://3dicons.co — CC0 1.0 (github.com/realvjy/3dicons). Clay style, dynamic angle; recoloured.');
    const imgs = await page.locator('img').evaluateAll((els) => els.map((i) => ({ src: i.getAttribute('src')!, w: i.getAttribute('width'), h: i.getAttribute('height') })));
    // Headshots plus 3D icons (sidebar and Currently shipping for).
    expect(imgs.length).toBeGreaterThan(8);
    for (const i of imgs) {
      expect(i.src).toMatch(/\.webp$/);
      expect(i.src.startsWith('data:')).toBe(false);
      expect(i.w && i.h).toBeTruthy();
    }
    // No images inside the expanding paragraphs or How I AI.
    expect(await page.locator('.xw img, #howai img').count()).toBe(0);
  });

  test('home is one centred sheet: profile, carousel, essays with their Substack subtitles, contact pill', async ({ page }) => {
    await open(page);
    const sheet = (await page.locator('.sheet').boundingBox())!;
    const content = (await page.locator('.desk').boundingBox())!;
    expect(Math.abs((sheet.x - content.x) - (content.x + content.width - sheet.x - sheet.width))).toBeLessThan(2);
    await expect(page.locator('.prof h1')).toHaveText('John Rubino');
    const pic = (await page.locator('.prof-pic img').boundingBox())!;
    expect([pic.width, pic.height]).toEqual([110, 110]);
    await expect(page.locator('.prof .round')).toHaveAttribute('href', /^mailto:/);
    // The carousel scrolls sideways inside the sheet, not the page.
    const list = page.locator('.now-list');
    expect(await list.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(() => list.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
    // Each essay card links to Substack and shows a subtitle.
    const cards = page.locator('.fc');
    expect(await cards.count()).toBeGreaterThan(0);
    for (const c of await cards.all()) {
      await expect(c.locator('a')).toHaveAttribute('href', /substack\.com/);
      expect(((await c.locator('.fc-s').textContent()) ?? '').trim().length).toBeGreaterThan(0);
    }
    expect(await page.locator('.fc-s span').first().evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('underline');
    // Top bar: hidden and inert at the top of the page; slides in once the profile scrolls away.
    const bar = page.locator('.topbar');
    await expect(bar.locator('a.tb-mail')).toHaveAttribute('href', /^mailto:/);
    await expect(bar.locator('a.tb-mail')).toHaveAttribute('aria-label', 'Email me');
    await expect(bar).toHaveAttribute('inert', '');
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(bar).toHaveClass(/\bon\b/);
    await expect(bar).not.toHaveAttribute('inert', '');
    expect((await bar.locator('.topbar-in').boundingBox())!.y).toBeLessThan(40);
    await expect(page.locator('.dock')).toHaveCount(0);
  });

  test('card icons are pixel art in tiles, and decorative', async ({ page }) => {
    await open(page);
    await expect(page.locator('.now-item .tile img.pi')).toHaveCount(3);
    expect(await page.locator('.now-item img.pi').first().evaluate((e) => getComputedStyle(e).imageRendering)).toBe('pixelated');
    const named = await page.locator('img.i3, img.pi').evaluateAll((els) => els.filter((e) => e.getAttribute('alt') !== '').length);
    expect(named).toBe(0);
  });

  test('landmarks, headings and link names', async ({ page }) => {
    await open(page);
    await expect(page.locator('nav[aria-label="Site"]')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('John Rubino');
    // Intro structure: greeting, the sentence with the name, second paragraph.
    const order = await page.locator('.hero-top > *').evaluateAll((els) => els.map((e) => e.className.split(' ')[0] || e.nodeName));
    expect(order.filter((c) => ['hello', 'stand', 'body'].includes(c))).toEqual(['hello', 'stand', 'body']);
    await expect(page.locator('p.stand .nm')).toHaveText('John Rubino');
    // The photo sits in the profile header only, not inline in the intro (John's request).
    await expect(page.locator('.hero-top img, .portrait')).toHaveCount(0);
    // The contact links were removed from the intro at John's request.
    await expect(page.locator('.contact')).toHaveCount(0);
    // "Currently shipping for" sits right under the intro.
    await expect(page.locator('#h-now')).toHaveText('Currently shipping for');
    await expect(page.locator('.now-t')).toHaveText(['Bank of New York', 'Colllective Design', 'Design Thinker']);
    const y = (s: string) => page.locator(s).evaluate((e) => e.getBoundingClientRect().top);
    expect(await y('.now')).toBeGreaterThan(await y('p.body'));
    for (const s of await page.locator('main section').all()) {
      const id = (await s.getAttribute('aria-labelledby'))!;
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
    const unnamed = await page.locator('a').evaluateAll((els) => els.filter((a) => !(a.textContent ?? '').trim() && !a.getAttribute('aria-label')).length);
    expect(unnamed).toBe(0);
  });
});

test.describe('contrast', () => {
  // The depth effects (gloss, embossed and stamped labels, paper cards) must keep text at WCAG AA.
  for (const viewport of [DESKTOP, { width: 390, height: 844 }]) {
    test(`all text meets AA contrast at ${viewport.width}px, with every paragraph open`, async ({ page }) => {
      await open(page, viewport);
      const hl = page.locator('.hero-top button.hl');
      while (await hl.count()) await hl.first().click();
      await page.locator('.tools-b').click();
      await page.evaluate(() => document.querySelectorAll('.rv').forEach((e) => e.classList.add('in')));
      await page.waitForTimeout(900);
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      const failures = results.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')}: ${n.failureSummary?.split('\n').slice(1).join(' ')}`));
      expect(failures).toEqual([]);
    });
  }
});

test.describe('layout', () => {
  test('the front sheet is as tall as its content, centred, with no inner scrollbar at 1440 × 900', async ({ page }) => {
    await open(page);
    const m = await page.evaluate(() => {
      const hero = document.querySelector('#home')!;
      const sheet = document.querySelector('.sheet')!.getBoundingClientRect();
      return { scrollH: hero.scrollHeight, clientH: hero.clientHeight, left: sheet.left, right: window.innerWidth - sheet.right, w: sheet.width, pageW: document.documentElement.scrollWidth };
    });
    expect(m.scrollH).toBeLessThanOrEqual(m.clientH);
    expect(m.w).toBe(1040);
    expect(Math.abs(m.left - m.right)).toBeLessThan(2);
    expect(m.pageW).toBe(1440);
  });

  for (const width of [1280, 1440, 1920]) {
    test(`nothing overlaps at ${width}px wide`, async ({ page }) => {
      await open(page, { width, height: 900 });
      const m = await page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const hit = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
        const pairs: [string, string][] = [
          ['.logo', '.sheet'], ['.hero-top', '.now'], ['.now', '.foot'],
          ['.ai-l', '.ai-r'], ['.feed', '#howai'],
        ];
        return {
          clashes: pairs.filter(([a, b]) => hit(box(a), box(b))).map((p) => p.join(' × ')),
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          clipped: [...document.querySelectorAll('.ac h4, .nm, .now-t')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
        };
      });
      expect(m.clashes).toEqual([]);
      expect(m.overflowX).toBeLessThanOrEqual(0);
      expect(m.clipped).toEqual([]);
    });
  }

  test('mobile: no horizontal page scroll; tapping the corner opens the fold, tapping elsewhere closes it', async ({ page }) => {
    await open(page, { width: 390, height: 844 });
    const m = await page.evaluate(() => ({
      pageW: document.documentElement.scrollWidth,
      // The "Currently shipping for" carousel scrolls sideways inside itself, so its cards may run past the edge.
      wide: [...document.querySelectorAll('main *')].filter((e) => !e.closest('.now-list') && e.getBoundingClientRect().right > 390.5).map((e) => `${e.nodeName}.${e.getAttribute('class')}`),
    }));
    expect(m.pageW).toBe(390);
    expect(m.wide).toEqual([]);
    await page.locator('.corner').click();
    await expect(page.locator('.corner')).toHaveAttribute('aria-expanded', 'true');
    // The corner stays a toggle, and the deepest page's label sits clear of it.
    const cb = (await page.locator('.corner').boundingBox())!;
    const lb = (await page.locator('.leaf-t').last().boundingBox())!;
    expect(lb.x + lb.width / 2).toBeLessThan(cb.x);
    await expect(page.locator('.leaf-t').first()).toHaveCSS('opacity', '1');
    await page.mouse.click(30, 700);
    await expect(page.locator('.corner')).toHaveAttribute('aria-expanded', 'false');

    // The page itself can't be scrolled sideways.
    await page.evaluate(() => window.scrollTo(200, 0));
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
});
