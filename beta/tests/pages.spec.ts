import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { SIZES, SIZES_LABEL } from './typeScale';

/** The Labs, About, Writing and Resume pages (run `npm run build` first). */

const PAGES = [
  { path: '/labs', label: 'Labs', title: 'Labs · John Rubino, senior product designer' },
  { path: '/about', label: 'About', title: 'About · John Rubino, senior product designer' },
  { path: '/writing', label: 'Writing', title: 'Writing · John Rubino, senior product designer' },
  { path: '/board', label: 'Mind board', title: 'Mind board · John Rubino, senior product designer' },
  { path: '/resume', label: 'Resume', title: 'Resume · John Rubino, senior product designer' },
];

async function open(page: Page, path: string, viewport = { width: 1440, height: 900 }) {
  await page.setViewportSize(viewport);
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => {
    const el = document.querySelector('.bar-nav a');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactProps'));
  });
}

test('pages enter in order from the top, and hold still for reduced motion', async ({ page }) => {
  await page.goto('/about');
  const delays = await page.evaluate(() => [...document.querySelectorAll('.page-in > *')].map((el) => parseFloat(getComputedStyle(el).animationDelay) * 1000));
  expect(delays.length).toBeGreaterThan(3);
  for (let i = 1; i < delays.length; i++) expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1]);
  // Every block has settled by about a second and a half.
  await page.evaluate(() => Promise.all(document.querySelector('main')!.getAnimations({ subtree: true }).map((a) => a.finished)));
  await expect(page.locator('.page-t')).toHaveCSS('opacity', '1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about');
  await expect(page.locator('.page-in > .lede, .page-in > .about-hero').first()).toHaveCSS('animation-name', 'none');
});

test('the page fades out while the pill slides, and the next page opens as it lands', async ({ page }) => {
  await open(page, '/about');
  await page.evaluate(() => Promise.all(document.querySelector('main')!.getAnimations({ subtree: true }).map((a) => a.finished)));
  const original = await page.locator('.bar, .bar-thumb, .cdock, .cdock-avatar').elementHandles();
  await page.locator('.bar-nav a', { hasText: 'Writing' }).click();
  // Before the next page opens, the old one is already on its way out with the pill mid-slide.
  await expect(page.locator('html')).toHaveClass(/is-leaving/);
  await expect(page.locator('.bar-nav')).toHaveClass(/is-moving/);
  await page.waitForURL(/\/writing/);
  expect(original).toHaveLength(4);
  for (const node of original) expect(await node.evaluate(el => el.isConnected)).toBe(true);
  await expect(page.locator('main')).toHaveAttribute('data-route', 'writing');
  await expect(page).toHaveTitle('Writing · John Rubino, senior product designer');
  await expect(page.locator('.bar-nav [aria-current]')).toHaveText('Writing');
  await expect(page.locator('html')).not.toHaveClass(/is-leaving/);
});

for (const p of PAGES) {
  test.describe(p.label, () => {
    test('is its own prerendered page, marked current in the site bar', async ({ page }) => {
      const res = await page.request.get(p.path);
      const html = await res.text();
      expect(res.status()).toBe(200);
      expect(html).toContain(`data-route="${p.path.slice(1)}"`);
      expect(html).toContain(`<h1 class="page-t"`);
      await open(page, p.path);
      await expect(page).toHaveTitle(p.title);
      await expect(page.locator('h1')).toHaveText(p.label);
      await expect(page.locator('header.bar .bar-nav a[aria-current="page"]')).toHaveText(p.label);
      await expect(page.locator('main section').first()).toHaveAttribute('aria-labelledby', /.+/);
    });

    test('all text meets AA contrast', async ({ page }) => {
      await open(page, p.path);
      if (p.path === '/labs') await page.locator('.lab-story').click();
      await page.waitForTimeout(600);
      // Measure the page as it rests: let the page-load entrance finish first.
      await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'enter').map((a) => a.finished)));
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(results.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
    });

    test(`type: only ${SIZES_LABEL}, one typeface, no italics`, async ({ page }) => {
      await open(page, p.path);
      if (p.path === '/labs') await page.locator('.lab-story').click();
      const r = await page.evaluate((allowed) => {
        const odd: string[] = []; const fam = new Set<string>(); let italic = 0;
        for (const el of document.body.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (cs.fontStyle !== 'normal') italic++;
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
          fam.add(cs.fontFamily.split(',')[0].replace(/["']/g, '').trim());
          if (!allowed.includes(cs.fontSize)) odd.push(`${el.nodeName}.${el.getAttribute('class')} ${cs.fontSize}`);
        }
        return { odd, fam: [...fam], italic };
      }, SIZES);
      expect(r.odd).toEqual([]);
      expect(r.fam).toEqual(['Google Sans']);
      expect(r.italic).toBe(0);
    });

    test('phone: no horizontal page scroll', async ({ page }) => {
      await open(page, p.path, { width: 390, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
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

  test('Labs lists the three projects and opens the Navori worksheet', async ({ page }) => {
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
});

test.describe('Mind board', () => {
  test('level 0: the groups are islands of dots, each a button', async ({ page }) => {
    await open(page, '/board');
    await expect(page.locator('canvas.mb-dots')).toBeVisible();
    await expect(page.locator('.mb-pill.isl:not(.gone)')).toHaveText(['Tools', 'Inspiration', 'Portfolios']);
    await expect(page.locator('.mb-crumbs [aria-current="location"]')).toHaveText('All');
    // Regions stay hidden until you zoom into an island.
    await expect(page.locator('.mb-pill.reg[tabindex="0"]')).toHaveCount(0);
    // The canvas has drawn dots.
    await page.waitForTimeout(1900);
    const inked = await page.locator('canvas.mb-dots').evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
      return n;
    });
    expect(inked).toBeGreaterThan(2000);
  });

  test('level 1: an island zooms in to its regions; Escape steps back out', async ({ page }) => {
    await open(page, '/board');
    await page.locator('.mb-pill.isl', { hasText: 'Tools' }).click();
    await expect(page.locator('.mb-crumbs')).toContainText('All›Tools');
    const regions = page.locator('.mb-pill.reg:not(.gone)');
    await expect(regions).toHaveCount(3);
    await expect(regions.first()).toBeFocused();
    await expect(regions).toHaveText(['Design to code', 'AI agents', 'Craft references']);
    await expect(page.locator('.mb-pill.isl', { hasText: 'Tools' })).toHaveClass(/gone/);
    await page.keyboard.press('Escape');
    await expect(page.locator('.mb-crumbs [aria-current="location"]')).toHaveText('All');
    await expect(page.locator('.mb-pill.isl', { hasText: 'Tools' })).toBeFocused();
  });

  test('level 2: a region floats its items as cards; one in focus, the others bring forward', async ({ page }) => {
    await open(page, '/board');
    await page.locator('.mb-pill.isl', { hasText: 'Tools' }).click();
    const region = page.locator('.mb-pill.reg:not(.gone)').first();
    await region.click();
    const on = page.locator('.mb-card.on');
    await expect(on.locator('.mb-t')).toHaveText('Figma MCP');
    await expect(on.locator('.mb-t')).toBeFocused();
    await expect(on.locator('.bd-k')).toHaveText('Tools');
    await expect(on.locator('a.bd-l')).toHaveAttribute('href', /substack\.com/);
    const mini = page.locator('.mb-card:not(.on) button.mb-mini');
    await expect(mini.locator('.mb-mt')).toContainText(['Figma Make', 'Claude Design', 'Lovable']);
    // Cards are spread wider than the stage, so a far one may sit outside it: select it as a pointer would once it's in view.
    await mini.filter({ hasText: 'Lovable' }).evaluate((b: HTMLButtonElement) => b.click());
    await expect(page.locator('.mb-card.on .mb-t')).toHaveText('Lovable');
    await expect(page.locator('.mb-card.on .mb-t')).toBeFocused();
    // The breadcrumb steps back to the island, and focus lands on the region you came from.
    await page.locator('.mb-crumbs button', { hasText: 'Tools' }).click();
    await expect(page.locator('.mb-float')).toHaveAttribute('inert', '');
    await expect(region).toBeFocused();
  });

  test('every item is reachable: the AI tools, then the UX Design Weekly picks', async ({ page }) => {
    await open(page, '/board');
    const seen: Record<string, string[]> = {};
    for (const island of ['Tools', 'Inspiration', 'Portfolios']) {
      if (island !== 'Tools') await page.locator('.mb-crumbs button', { hasText: 'All' }).click();
      await page.locator('.mb-pill.isl', { hasText: island }).click();
      seen[island] = [];
      const n = await page.locator('.mb-pill.reg:not(.gone)').count();
      expect(n).toBe(3);
      for (let i = 0; i < n; i++) {
        await page.locator('.mb-pill.reg:not(.gone)').nth(i).click();
        expect(await page.locator('.mb-card').count()).toBeGreaterThan(0);
        seen[island].push(...await page.locator('.mb-card .mb-t, .mb-card .mb-mt').allTextContents());
        await page.keyboard.press('Escape');
      }
    }
    expect(seen.Tools.sort()).toEqual([
      'Claude Design', 'Codex', 'Design Engineer Craft', 'Details That Make Interfaces Feel Better', 'Devin', 'Figma MCP', 'Figma Make',
      'Gemini Gems', 'Impeccable', 'Just a Design List', 'Kombai Gallery', 'Lovable', 'Refero Styles', 'ui-feed',
    ].sort());
    expect(seen.Inspiration).toHaveLength(9);
    expect(seen.Inspiration).toContain('Portfolio tips');
    expect(seen.Portfolios).toHaveLength(10);
    expect(seen.Portfolios).toContain('Zui Chen');
  });

  test('a resource card says what it is, where it came from, and links out', async ({ page }) => {
    await open(page, '/board');
    await page.locator('.mb-pill.isl', { hasText: 'Portfolios' }).click();
    await page.locator('.mb-pill.reg:not(.gone)').first().click();
    const on = page.locator('.mb-card.on');
    await expect(on.locator('.mb-t')).toHaveText('Zui Chen');
    await expect(on.locator('.bd-a')).toContainText('NYC product designer');
    await expect(on.locator('.bd-n')).toHaveText(/^Builds what he designs/);
    await expect(on.locator('a.bd-l')).toHaveAttribute('href', 'https://www.zui.ooo/');
    await expect(on.locator('a.bd-l')).toHaveText(/Visit zui\.ooo/);
    await expect(on.locator('.bd-s')).toHaveText('UX Design Weekly #583 · Apr 13, 2026');
    // Its preview image is the site's own share image, saved with the site and loaded.
    await expect(on.locator('img.bd-img')).toHaveAttribute('src', /portfolios-zui-chen.*\.webp/);
    expect(await on.locator('img.bd-img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('.mb-card:not(.on) img.mb-img').first()).toBeAttached();
  });

  test('the board has no placeholder text left: intro, region names and every note are written', async ({ page }) => {
    await open(page, '/board');
    await expect(page.locator('.lede')).not.toContainText(/Placeholder|\[/);
    for (const island of ['Tools', 'Inspiration', 'Portfolios']) {
      if (island !== 'Tools') await page.locator('.mb-crumbs button', { hasText: 'All' }).click();
      await page.locator('.mb-pill.isl', { hasText: island }).click();
      for (let r = 0; r < 3; r++) {
        await expect(page.locator('.mb-pill.reg:not(.gone)').nth(r)).not.toHaveText(/Placeholder|to name|\[/);
        await page.locator('.mb-pill.reg:not(.gone)').nth(r).click();
        const n = await page.locator('.mb-card').count();
        for (let i = 0; i < n; i++) {
          const card = page.locator('.mb-card').nth(i);
          if (i) await card.locator('button').evaluate((b: HTMLButtonElement) => b.click());
          await expect(page.locator('.mb-card.on .bd-n')).not.toHaveText(/Placeholder|^\s*$|\[/);
        }
        await page.keyboard.press('Escape');
      }
    }
  });

  test('cards in a region never overlap, whichever one is open', async ({ page }) => {
    await open(page, '/board');
    await page.locator('.mb-pill.isl', { hasText: 'Tools' }).click();
    await page.locator('.mb-pill.reg:not(.gone)').first().click();
    const n = await page.locator('.mb-card').count();
    for (let i = 0; i < n; i++) {
      const card = page.locator('.mb-card').nth(i);
      if (!(await card.evaluate((e) => e.classList.contains('on')))) await card.locator('button').evaluate((b: HTMLButtonElement) => b.click());
      await expect(card).toHaveClass(/\bon\b/);
      await page.waitForTimeout(1200);
      const worst = await page.$$eval('.mb-card > .mb-in', (els) => {
        const r = els.map((e) => e.getBoundingClientRect());
        let w = 0;
        for (let a = 0; a < r.length; a++) for (let b = a + 1; b < r.length; b++) {
          w = Math.max(w, Math.max(0, Math.min(r[a].right, r[b].right) - Math.max(r[a].left, r[b].left)) * Math.max(0, Math.min(r[a].bottom, r[b].bottom) - Math.max(r[a].top, r[b].top)));
        }
        return w;
      });
      expect(worst).toBe(0);
    }
  });

  test('each region is a field of real cards, with no stand-ins, to browse by drag and scroll', async ({ page }) => {
    await open(page, '/board');
    await page.locator('.mb-pill.isl', { hasText: 'Tools' }).click();
    await page.locator('.mb-pill.reg:not(.gone)').first().click();
    expect(await page.locator('.mb-card').count()).toBeGreaterThan(2);
    await expect(page.locator('.mb-card .mb-mt', { hasText: /Filler/ })).toHaveCount(0);
    const panx = () => page.locator('.mb-stage').evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--panx')));
    expect(await panx()).toBe(0);
    const st = (await page.locator('.mb-stage').boundingBox())!;
    // Scroll toward the next card along, wherever it sits.
    const next = page.locator('.mb-card:not(.on)').first();
    const fx = parseFloat((await next.evaluate((e) => getComputedStyle(e).getPropertyValue('--fx'))));
    const fy = parseFloat((await next.evaluate((e) => getComputedStyle(e).getPropertyValue('--fy'))));
    await page.mouse.move(st.x + 60, st.y + st.height - 40);
    await page.mouse.wheel(fx, fy);
    await expect.poll(async () => panx()).not.toBe(0);
    // Browsing opens whichever card comes nearest the middle, then eases it there. No click needed.
    await expect(page.locator('.mb-card.on .mb-t')).not.toHaveText('Figma MCP');
    const centred = async () => {
      const c = (await page.locator('.mb-card.on').boundingBox())!;
      return Math.hypot(c.x + c.width / 2 - (st.x + st.width / 2), c.y + c.height / 2 - (st.y + st.height / 2));
    };
    await expect.poll(centred, { timeout: 4000 }).toBeLessThan(18); // the pointer parallax nudges it a few px
    // Nothing scrolls the stage itself, even a click that lands mid-zoom.
    expect(await page.locator('.mb-stage').evaluate((e) => e.scrollLeft + e.scrollTop)).toBe(0);
    // A drag browses the same way.
    const before = await page.locator('.mb-card.on .mb-t').textContent();
    // Grab another card and pull it to the middle.
    const other = (await page.locator('.mb-card:not(.on)').first().boundingBox())!;
    const ox = other.x + other.width / 2, oy = other.y + other.height / 2;
    await page.mouse.move(ox, oy);
    await page.mouse.down();
    await page.mouse.move(st.x + st.width / 2, st.y + st.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(page.locator('.mb-card.on .mb-t')).not.toHaveText(before!);
    await expect.poll(centred, { timeout: 4000 }).toBeLessThan(18); // the pointer parallax nudges it a few px
  });

  test('zooming between a region and its cards is a cross-fade, not a cut', async ({ page }) => {
    await open(page, '/board');
    await page.locator('.mb-pill.isl', { hasText: 'Tools' }).click();
    await page.waitForTimeout(900);
    // At the island, the nearest region's cards are already on the stage, invisible and untouchable.
    const fo = () => page.locator('.mb-stage').evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--fo')));
    await expect(page.locator('.mb-float')).toHaveAttribute('inert', '');
    expect(await fo()).toBeLessThan(0.05);
    // Going in, the cards fade up through the middle values as the camera zooms.
    await page.locator('.mb-pill.reg:not(.gone)').first().click();
    const seen = new Set<number>();
    for (let i = 0; i < 30; i++) { seen.add(Math.round((await fo()) * 4)); await page.waitForTimeout(25); }
    expect([...seen].filter((v) => v > 0 && v < 4).length).toBeGreaterThan(0);
    await expect.poll(fo).toBeGreaterThan(0.99);
    // Stepping out fades them back down, and the field stops taking input.
    await page.keyboard.press('Escape');
    await expect(page.locator('.mb-float')).toHaveAttribute('inert', '');
    await expect.poll(fo).toBeLessThan(0.05);
  });

  test('trackpad: scroll moves the map, pinch zooms, and pinching in and out changes level', async ({ page }) => {
    await open(page, '/board');
    await page.waitForTimeout(1900);
    const st = (await page.locator('.mb-stage').boundingBox())!;
    const pill = page.locator('.mb-pill.isl', { hasText: 'Tools' });
    const at = async () => (await pill.boundingBox())!;
    // A pinch arrives as a wheel event with ctrlKey set.
    const wheel = (x: number, y: number, dx: number, dy: number, ctrl = false) => page.locator('.mb-stage').evaluate(
      (el, a) => el.dispatchEvent(new WheelEvent('wheel', { clientX: a.x, clientY: a.y, deltaX: a.dx, deltaY: a.dy, ctrlKey: a.ctrl, bubbles: true, cancelable: true })),
      { x, y, dx, dy, ctrl },
    );
    const a = await at();
    await wheel(st.x + st.width / 2, st.y + st.height / 2, 80, 0);
    await expect.poll(async () => (await at()).x).toBeLessThan(a.x - 40);
    // Pinch in over the Tools island: the camera follows, and past the line the island opens.
    const b = await at();
    const k0 = await page.locator('.mb-pill.isl', { hasText: 'Inspiration' }).boundingBox();
    for (let i = 0; i < 6; i++) { await wheel(b.x + b.width / 2, b.y + b.height / 2 + 30, 0, -12, true); await page.waitForTimeout(16); }
    await expect(page.locator('.mb-crumbs [aria-current="location"]')).toHaveText('Tools');
    // No jump: right after crossing, the map is still where the fingers left it.
    const k1 = await page.locator('.mb-pill.isl', { hasText: 'Inspiration' }).boundingBox();
    expect(k1!.x).toBeGreaterThan(k0!.x);
    // Keep pinching over a region and its cards grow out of it.
    await page.waitForTimeout(1100);
    const r = (await page.locator('.mb-pill.reg:not(.gone)').first().boundingBox())!;
    for (let i = 0; i < 8; i++) { await wheel(r.x + r.width / 2, r.y + r.height / 2, 0, -12, true); await page.waitForTimeout(16); }
    await expect(page.locator('.mb-card.on')).toHaveCount(1);
    await page.waitForTimeout(1100);
    // Pinch out all the way.
    for (let i = 0; i < 30; i++) { await wheel(st.x + st.width / 2, st.y + st.height / 2, 0, 14, true); await page.waitForTimeout(16); }
    await expect(page.locator('.mb-crumbs [aria-current="location"]')).toHaveText('All');
  });
  test('scroll and drag roam from island to island, and a pinch dives in, with no clicks', async ({ page }) => {
    await open(page, '/board');
    await page.locator('.mb-pill.isl', { hasText: 'Tools' }).click();
    await page.waitForTimeout(1100);
    const st = (await page.locator('.mb-stage').boundingBox())!;
    const cx = st.x + st.width / 2, cy = st.y + st.height / 2;
    const here = page.locator('.mb-crumbs [aria-current="location"]');
    const wheel = (dx: number, dy: number, ctrl = false) => page.locator('.mb-stage').evaluate(
      (el, a) => el.dispatchEvent(new WheelEvent('wheel', { clientX: a.x, clientY: a.y, deltaX: a.dx, deltaY: a.dy, ctrlKey: a.ctrl, bubbles: true, cancelable: true })),
      { x: cx, y: cy, dx, dy, ctrl },
    );
    // Scroll sideways along the map: you arrive in the next island, then the one after.
    const seen: string[] = [];
    for (let i = 0; i < 60 && seen.at(-1) !== 'Portfolios'; i++) {
      await wheel(40, 0); await page.waitForTimeout(16);
      const t = (await here.textContent())!;
      if (t !== seen.at(-1)) seen.push(t);
    }
    expect(seen).toEqual(['Tools', 'Inspiration', 'Portfolios']);
    // Drag back the other way, and you're in Inspiration again.
    await page.mouse.move(cx - 200, cy);
    await page.mouse.down();
    for (let i = 1; i <= 20 && (await here.textContent()) !== 'Inspiration'; i++) await page.mouse.move(cx - 200 + i * 30, cy, { steps: 2 });
    await page.mouse.up();
    await expect(here).toHaveText('Inspiration');
    // Pinch in where you are: into one of its regions, and its cards.
    await page.waitForTimeout(400);
    for (let i = 0; i < 40 && (await page.locator('.mb-card.on').count()) === 0; i++) { await wheel(0, -12, true); await page.waitForTimeout(16); }
    await expect(page.locator('.mb-card.on')).toHaveCount(1);
    await expect(page.locator('.mb-card.on .bd-k')).toHaveText('Inspiration');
  });
});
