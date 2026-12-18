import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SIZES_LABEL, TYPE } from './typeScale';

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
    const el = document.querySelector('button.hl');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactProps'));
  });
}

test.describe('site bar', () => {
  test('the bar holds the photo, every page and email, and matches the live site order', async ({ page }) => {
    await open(page);
    await expect(page.locator('nav.side, .side-tray, .strip, .paper, .leaf, .corner')).toHaveCount(0);
    const nav = page.locator('header.bar nav[aria-label="Site"] a');
    await expect(nav).toHaveText(['Home', 'Labs', 'About', 'Writing', 'Mind board', 'Resume']);
    expect(await nav.evaluateAll((els) => els.map((e) => e.getAttribute('href')))).toEqual(['/', '/labs', '/about', '/writing', '/board', '/resume']);
    await expect(page.locator('header.bar .bar-nav a[aria-current="page"]')).toHaveText('Home');
    await expect(page.locator('header.bar .bar-me')).toHaveAttribute('href', '/');
    await expect(page.locator('header.bar .bar-pic img')).toHaveCount(1);
    await expect(page.locator('header.bar .bar-mail')).toHaveAttribute('href', /^mailto:/);
    await expect(page.locator('a[href*="johnrubino.design/about"]')).toHaveCount(0);
    // The bar's edges line up with the sheet's.
    for (const width of [1100, 1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const bar = (await page.locator('.bar-in').boundingBox())!;
      const sheet = (await page.locator('.sheet').boundingBox())!;
      expect(Math.abs(bar.x - sheet.x), `left at ${width}`).toBeLessThan(1);
      expect(Math.abs(bar.x + bar.width - sheet.x - sheet.width), `right at ${width}`).toBeLessThan(1);
    }
    await page.setViewportSize(DESKTOP);
    // The case-study menu and the Every stop section were removed at John's request.
    await expect(page.locator('[data-stop], #list, .preview')).toHaveCount(0);
  });

  test('the bar stays at the top while scrolling, with no container: a layer blur', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.scrollTo(0, 1500));
    await page.waitForTimeout(100);
    expect((await page.locator('.bar-in').boundingBox())!.y).toBeLessThan(2);
    const st = await page.locator('.bar-in').evaluate((e) => { const c = getComputedStyle(e); return c.backgroundColor + '|' + c.boxShadow + '|' + c.borderTopWidth; });
    expect(st).toBe('rgba(0, 0, 0, 0)|none|0px');
    expect(await page.locator('.bar').evaluate((e) => getComputedStyle(e, '::after').backdropFilter)).toContain('blur');
  });

  test('phones get a page menu, with Resume and the creature in the bar', async ({ page }) => {
    await open(page, { width: 390, height: 844 });
    const menu = page.locator('.bar-menu');
    const sheet = page.locator('nav.bar-sheet');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.bar-resume')).toBeVisible();
    await expect(page.locator('.bar-ask')).toBeVisible();
    await expect(page.locator('.bar-nav')).not.toBeVisible();
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(sheet.locator('a')).toHaveText(['Home', 'Labs', 'About', 'Writing', 'Mind board', 'Resume']);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    // Desktop keeps the page links and hides the phone controls.
    await page.setViewportSize(DESKTOP);
    await expect(page.locator('.bar-nav')).toBeVisible();
    await expect(page.locator('.bar-menu, .bar-resume, .bar-ask')).toHaveCount(3);
    for (const el of await page.locator('.bar-menu, .bar-resume, .bar-ask').all()) await expect(el).toBeHidden();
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
    // Five in the two-sentence intro, plus Wove waiting inside the closed "product designer" paragraph.
    expect(await words.count()).toBe(6);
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
    await expect(page.locator('p.stand')).toContainText('designing how advisors open accounts, move assets and lend');
    expect(await page.locator('p.stand').evaluate((p) => [...p.querySelectorAll('*')].some((e) => e.textContent === 'open accounts'))).toBe(false);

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

  test('words read as dotted underlines, not pills, and the greeting is gone', async ({ page }) => {
    await open(page);
    const style = await word(page, 'fowa').evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.textDecorationStyle, c.borderTopWidth]; });
    expect(style).toEqual(['rgba(0, 0, 0, 0)', 'dotted', '0px']);
    await expect(page.locator('.hello, .greet, .prof')).toHaveCount(0);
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
    test(`only ${SIZES_LABEL}, one typeface and no italics at ${viewport.width}px`, async ({ page }) => {
      await open(page, viewport);
      // Open everything so hidden paragraphs are measured too.
      const hl = page.locator('.hero-top button.hl');
      while (await hl.count()) await hl.first().click();
      await page.locator('.tools-b').click();

      const report = await page.evaluate((allowed) => {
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
          if (!allowed.includes(cs.fontSize)) odd.push(`${el.nodeName}.${el.getAttribute('class')} ${cs.fontSize}`);
        }
        return { sizes: [...sizes].sort(), families: [...families].sort(), italics, odd };
      }, SIZES);
      expect(report.odd).toEqual([]);
      expect(report.italics).toEqual([]);
      expect(report.families).toEqual(['Google Sans']);
      // Home uses every step but the page-title one (it has no page title).
      expect(report.sizes).toEqual([...new Set([TYPE['12'], TYPE['16'], TYPE['22'], TYPE.lead, TYPE.section])].sort());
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
  test('the How I AI tag is gone and both slots are present and untouched', async ({ page }) => {
    await open(page);
    // The sign-off slot was removed at John's request.
    await expect(page.locator('.signoff')).toHaveCount(0);
    // How I AI was rewritten (Batch 2): the placeholder tag is gone and an opening line sits under the heading.
    await expect(page.locator('.ph3')).toHaveCount(0);
    await expect(page.locator('#howai .ai-open')).toHaveText('I use AI in two modes: inside a locked design system at work, and to invent outside it on my own.');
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
    // The one dollar figure John approved (Batch 2): the Fully Paid Lending beta result. No others, and no years of experience.
    expect(text.replaceAll('$27M lent in a day', '')).not.toMatch(/\$\s?\d|\d\+?\s+years/i);

    // The legend, the latest-essay card and the Case studies key were removed from the hero at John's request.
    await expect(page.locator('.legend, .dt, .continue')).toHaveCount(0);
  });

  test('3dicons credit is in the head, and images are WebP files with set sizes', async ({ page }) => {
    await open(page);
    const head = await page.evaluate(() => document.head.innerHTML);
    expect(head).toContain('3D icons: 3dicons by Vijay Verma (realvjy), https://3dicons.co — CC0 1.0 (github.com/realvjy/3dicons). Clay style, dynamic angle; recoloured.');
    const imgs = await page.locator('img').evaluateAll((els) => els.map((i) => ({ src: i.getAttribute('src')!, w: i.getAttribute('width'), h: i.getAttribute('height') })));
    // The bar's photo plus the Work screens and icon.
    expect(imgs.length).toBeGreaterThanOrEqual(4);
    for (const i of imgs) {
      expect(i.src).toMatch(/\.webp$/);
      expect(i.src.startsWith('data:')).toBe(false);
      expect(i.w && i.h).toBeTruthy();
    }
    // No images inside the expanding paragraphs or How I AI.
    expect(await page.locator('.xw img, #howai img').count()).toBe(0);
  });

  test('home is one centred sheet: intro, Work, Currently, How I AI, then three essays', async ({ page }) => {
    await open(page);
    const sheet = (await page.locator('.sheet').boundingBox())!;
    const content = (await page.locator('.desk').boundingBox())!;
    expect(Math.abs((sheet.x - content.x) - (content.x + content.width - sheet.x - sheet.width))).toBeLessThan(2);
    expect(Math.round(sheet.width)).toBe(1040);
    await expect(page.locator('.sheet #howai')).toHaveCount(1);
    const how = (await page.locator('#howai').boundingBox())!;
    expect(how.y).toBeGreaterThan(sheet.y);
    expect(how.y + how.height).toBeLessThanOrEqual(sheet.y + sheet.height + 1);
    // Work comes straight after the intro (portfolio plan 2.1).
    const y = (s: string) => page.locator(s).evaluate((e) => e.getBoundingClientRect().top);
    const order = [await y('.hero-top'), await y('#h-work'), await y('#current-work'), await y('#howai'), await y('.feed')];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    await expect(page.locator('.now-list, .prof')).toHaveCount(0);
    // Three essays, each linking to Substack, then a link to the rest.
    const posts = page.locator('.feed li.fc a');
    await expect(posts).toHaveCount(3);
    for (const a of await posts.all()) await expect(a).toHaveAttribute('href', /substack\.com/);
    await expect(page.locator('a.fc-more')).toHaveAttribute('href', '/writing');
    await expect(page.locator('.dock, .topbar')).toHaveCount(0);
  });

  test('the first work screen shows in the first screen, and each card ends on a real button', async ({ page }) => {
    await open(page, { width: 1280, height: 800 });
    await expect(page.locator('#h-work')).toHaveText('Work');
    const shot = (await page.locator('.work-shot').first().boundingBox())!;
    expect(shot.y).toBeLessThan(800);
    const ctas = page.locator('a.btn.work-go');
    await expect(ctas).toHaveCount(3);
    // FoWA opens its public case study; the others still ask by email until theirs exist.
    await expect(ctas.first()).toHaveAttribute('href', '/future-of-wealth-advisory');
    await expect(ctas.first()).toContainText('Read the case study');
    for (const a of (await ctas.all()).slice(1)) await expect(a).toHaveAttribute('href', /^mailto:/);
    await open(page, { width: 390, height: 844 });
    expect((await page.locator('#h-work').boundingBox())!.y).toBeLessThan(844);
  });

  test('landmarks, headings and link names', async ({ page }) => {
    await open(page);
    await expect(page.locator('nav[aria-label="Site"]')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('John Rubino, senior product designer');
    // Intro structure: the sentence with the name, then the second paragraph.
    const order = await page.locator('.hero-top p').evaluateAll((els) => els.map((e) => e.className.split(' ')[0] || e.nodeName));
    expect(order.filter((c) => ['stand', 'body'].includes(c))).toEqual(['stand', 'body']);
    await expect(page.locator('p.stand .nm')).toHaveText('John Rubino');
    // The photo sits in the profile header only, not inline in the intro (John's request).
    await expect(page.locator('.hero-top img, .portrait')).toHaveCount(0);
    // The contact links were removed from the intro at John's request.
    await expect(page.locator('.contact')).toHaveCount(0);
    // "Currently shipping for" is one line under the work.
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
          ['.bar-in', '.sheet'], ['.hero-top', '.now'], ['.now', '.foot'],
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

  test('mobile: no horizontal page scroll; the pages sit behind a menu', async ({ page }) => {
    await open(page, { width: 390, height: 844 });
    const m = await page.evaluate(() => ({
      pageW: document.documentElement.scrollWidth,
      // The bar's tab links stay in the page for the creature, visually hidden.
      wide: [...document.querySelectorAll('body *')].filter((e) => !e.closest('.bar-nav') && e.getBoundingClientRect().right > 390.5).map((e) => `${e.nodeName}.${e.getAttribute('class')}`),
    }));
    expect(m.pageW).toBe(390);
    expect(m.wide).toEqual([]);
    await expect(page.locator('.bar-menu')).toBeInViewport();
    await expect(page.locator('.bar-mail')).toBeInViewport();

    // The page itself can't be scrolled sideways.
    await page.evaluate(() => window.scrollTo(200, 0));
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
});
