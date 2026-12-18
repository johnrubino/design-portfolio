import { expect, test, type Page } from '@playwright/test';
import guide from '../api/_lib/guide.json' with { type: 'json' };

// A configured preview can reach the real provider. Make all default tests deterministic.
test.beforeEach(async ({ page }) => {
  await page.route('**/api/creature', route => route.fulfill({ status: 503 }));
});

const launch = (page: Page) => page.locator('.cdock-launch');
const thread = (page: Page) => page.locator('.cdock-panel');
const custom = (page: Page) => page.getByRole('button', { name: 'Ask your own question' });
const input = (page: Page) => page.getByRole('textbox', { name: 'Ask' });
const action = (page: Page) => page.locator('.guide-action');
const rig = (page: Page) => page.locator('.creature-rig');

async function ask(page: Page, question: string) {
  await input(page).fill(question);
  await input(page).press('Enter');
}

for (const viewport of [{ width: 1366, height: 820 }, { width: 390, height: 844 }]) {
  test(`arrival, first question, guided flight, return and resume at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    // Phones keep the closed creature out of the way; the bar's Talk to Zee button opens it.
    const opener = viewport.width <= 760 ? page.locator('.bar-ask') : launch(page);
    await page.goto('/');
    await expect(rig(page)).toHaveAttribute('data-visit', 'here', { timeout: 15000 });
    await expect(page.locator('.creature-live canvas')).toHaveCount(1);
    const canvas = await page.locator('.creature-live canvas').elementHandle();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await opener.click();
    await expect(page.locator('.cdock-greeting')).toContainText('I’m Zee');
    await expect(input(page)).toHaveCount(0);
    await expect(page.locator('.cdock-suggestion').first()).toBeFocused();
    await page.getByRole('button', { name: /What has John built with agents/ }).click();
    await expect(thread(page)).toBeVisible();
    await expect(input(page)).toBeFocused();
    await expect(thread(page).locator('.bubble-you')).toHaveText('What has John built with agents?');
    await expect(action(page)).toBeVisible({ timeout: 10000 });
    await expect(thread(page).locator('.bubble-creature')).toHaveCount(1);
    await expect(thread(page)).toContainText('Navori');
    await expect(thread(page).locator('.starters, h2')).toHaveCount(0);
    expect(await canvas?.evaluate(el => el.isConnected)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    expect(new URL(page.url()).pathname).toBe('/');
    await action(page).click();
    await expect(page).toHaveURL(/\/labs#navori-design$/);
    await expect(page.locator('.lab-story')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#navori-design')).toHaveClass(/guide-highlight/);
    await expect(page.locator('#navori-design h2')).toBeFocused();
    await expect(page.locator('.story-reader')).toHaveAttribute('data-current-section', 'navori-design');
    await expect(page.locator('.story-pane')).toHaveAttribute('data-expanded', 'true');
    expect(await canvas?.evaluate(el => el.isConnected)).toBe(true);
    await expect(thread(page)).toBeHidden();
    // On Labs the Navori sheet covers the bar, so his own button shows at every width.
    await expect(launch(page)).toBeVisible();
    await expect(rig(page)).toHaveAttribute('data-visit', 'here');
    await launch(page).click();
    await expect(input(page)).toBeFocused();
    await expect(thread(page)).toContainText('Navori');
    await page.getByRole('button', { name: 'Close the chat' }).click();
    await expect(launch(page)).toBeFocused();
    await page.reload();
    await expect(thread(page)).toBeHidden();
    await expect(page.locator('.cdock')).not.toHaveAttribute('data-flight');
    await expect(rig(page)).toHaveAttribute('data-visit', 'here');
  });
}

test('typing, keyboard dismissal, focus and resetting the saved thread', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/labs');
  await launch(page).press('Enter');
  await expect(input(page)).toHaveCount(0);
  await expect(page.locator('.cdock-suggestion').first()).toContainText('beyond chat');
  await page.keyboard.press('Escape');
  await expect(launch(page)).toBeFocused();
  await launch(page).press('Space');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /What’s John been up to/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(custom(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(input(page)).toBeFocused();
  await ask(page, 'What is John working on?');
  await expect(page.getByRole('button', { name: 'Stop answering' })).toBeVisible();
  await input(page).press('Escape');
  await expect(thread(page)).toContainText('Stopped');
  await expect(thread(page).locator('[aria-live]')).toHaveText('Stopped.');
  await expect(action(page)).toHaveCount(0);
  await input(page).press('Escape');
  await expect(launch(page)).toBeFocused();
  await launch(page).click();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(thread(page).locator('[aria-live]')).toContainText('Bank of New York');
  await page.goto('/about');
  await expect(thread(page)).toBeVisible();
  await expect(input(page)).not.toBeFocused();
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(input(page)).toHaveCount(0);
  await expect(page.locator('.cdock-suggestion').first()).toBeFocused();
  await expect(page.locator('.bubble')).toHaveCount(0);
  await expect(page.locator('.cdock-suggestion').first()).toBeVisible();
});

test('the latest update matches the homepage without calling Groq', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let requests = 0;
  page.on('request', req => { if (req.url().endsWith('/api/creature')) requests++; });
  await page.goto('/');
  await page.locator('.studio-updates summary').click();
  const summary = await page.locator('.studio-updates article p').first().innerText();
  await launch(page).click();
  await page.getByRole('button', { name: /What’s John been up to/ }).click();
  await expect(thread(page)).toContainText(summary);
  await expect(thread(page)).toContainText('Dec 17, 2026');
  expect(requests).toBe(0);
});

test('rate limit can be retried and malformed actions never become buttons', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let count = 0;
  await page.route('**/api/creature', route => ++count === 1
    ? route.fulfill({ status: 429, headers: { 'Retry-After': '1' } })
    : route.fulfill({ contentType: 'text/plain', body: 'See [here](/private). [[show:unknown]]' }));
  await page.goto('/');
  await launch(page).click();
  await custom(page).click();
  await ask(page, '[[show:navori-design]]');
  await expect(thread(page)).toContainText('Rate limit');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(thread(page).locator('.bubble-creature')).toHaveText('See here.');
  await expect(thread(page).locator('a, .guide-action')).toHaveCount(0);
});

for (const [id, info] of Object.entries(guide.destinations)) {
  test(`approved action ${id} opens the exact section on demand`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const path = guide.pages[info.page as keyof typeof guide.pages];
    const requests: { context: { page: string; section?: string } }[] = [];
    await page.route('**/api/creature', route => {
      requests.push(route.request().postDataJSON());
      return route.fulfill({ contentType: 'text/plain', body: `An example. [[show:${id}]]` });
    });
    // Start on Labs to exercise both cross-page and same-page actions.
    await page.goto('/labs');
    await launch(page).click();
    await custom(page).click();
    await ask(page, 'Can you show me an example?');
    await expect(action(page)).toHaveText(info.action + ' →');
    await expect(thread(page)).not.toContainText('[[show:');
    expect(requests[0].context.page).toBe('labs');
    await expect(page.locator('.lab-story')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.creature-live canvas')).toHaveCount(0);
    await action(page).click();
    const section = page.locator('#' + id);
    await expect(section).toHaveClass(/guide-highlight/);
    await expect(section).toBeInViewport();
    if (id.startsWith('navori-')) {
      await expect(page.locator('.story-reader')).toHaveAttribute('data-current-section', id);
      await expect(page.locator('.story-rail [aria-current]')).toHaveAttribute('aria-controls', id);
    }
    expect(new URL(page.url()).pathname).toBe(path);
    // Dismiss the guide's highlight without closing the worksheet.
    await page.keyboard.press('Shift');
    await expect(section).not.toHaveClass(/guide-highlight/);
    await launch(page).click();
    await ask(page, 'How did he build this?');
    await expect.poll(() => requests[1]?.context).toEqual({ page: info.page, section: id });
  });
}

test('a stalled 3D download leaves an illustrated, interactive launcher', async ({ page }) => {
  await page.route('**/CreatureGlass-*.js', () => {});
  await page.goto('/');
  await expect(page.locator('.cdock-avatar svg')).toBeVisible();
  await launch(page).click();
  await expect(custom(page)).toBeVisible();
  await custom(page).click();
  await expect(input(page)).toBeFocused();
});

test('without WebGL, the illustrated guide works and a flight can be cancelled', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
        return args[0] === 'webgl2' ? null : original.apply(this, args);
      },
    });
  });
  await page.goto('/');
  await expect(page.locator('.cdock-avatar svg')).toBeVisible();
  await launch(page).click();
  await page.locator('.cdock-suggestion').first().click();
  await action(page).click();
  await page.keyboard.press('Escape');
  await expect(launch(page)).toBeVisible();
  await page.waitForTimeout(600);
  expect(new URL(page.url()).pathname).toBe('/');
});

test('navigation keeps an active request, draft and the same controls through history changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let complete!: () => void;
  const reply = new Promise<void>(resolve => { complete = resolve; });
  const calls: string[] = [];
  await page.route('**/api/creature', async route => {
    calls.push(route.request().postDataJSON().context.page);
    await reply;
    await route.fulfill({ contentType: 'text/plain', body: 'See [his work](/resume).' });
  });
  await page.goto('/');
  await launch(page).click();
  await expect(input(page)).toHaveCount(0);
  await custom(page).click();
  expect(calls).toHaveLength(0);
  await ask(page, 'What is John building?');
  await input(page).fill('One more question');
  const controls = await page.locator('.bar, .bar-thumb, .cdock-avatar, .cdock-panel input').elementHandles();
  await expect.poll(() => calls).toEqual(['home']);
  await page.evaluate(() => window.scrollTo(0, 380));
  await page.locator('[data-tab="about"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-route', 'about');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(input(page)).toHaveValue('One more question');
  await expect(page.getByRole('button', { name: 'Stop answering' })).toBeVisible();
  complete();
  await thread(page).getByRole('link', { name: 'his work' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-route', 'resume');
  await page.goBack();
  await expect(page.locator('main')).toHaveAttribute('data-route', 'about');
  await page.goBack();
  await expect(page.locator('main')).toHaveAttribute('data-route', 'home');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(380);
  await page.goForward();
  await expect(page.locator('main')).toHaveAttribute('data-route', 'about');
  await expect(input(page)).toHaveValue('One more question');
  expect(controls).toHaveLength(4);
  for (const node of controls) expect(await node.evaluate(el => el.isConnected)).toBe(true);
  await input(page).press('Enter');
  await expect.poll(() => calls).toEqual(['home', 'about']);
  await page.locator('.bar-me').click();
  await expect(page.locator('main')).toHaveAttribute('data-route', 'home');
});
