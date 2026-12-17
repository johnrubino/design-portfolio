import { expect, test, type Page } from '@playwright/test';

// Keep scripted replies predictable even with a real preview credential.
test.beforeEach(async ({ context }) => {
  await context.route('**/api/creature', route => route.fulfill({ status: 503 }));
});

const STARTER = 'What has he written?';
const PREFIX = 'Design Thinker is John’s Substack, with essays on design practice and AI.';

async function arrived(page: Page) {
  await page.goto('/sandbox');
  await expect(page.locator('.creature-rig')).toHaveAttribute('data-visit', 'here', { timeout: 20_000 });
}

const reply = (page: Page) => page.locator('.bubble-creature').nth(1);
const action = (page: Page) => page.locator('.ask-row button');

test('rate limits show a countdown before a live retry', async ({ page }) => {
  await page.route('**/api/creature', route => route.fulfill({
    status: 429, headers: { 'Retry-After': '6' }, body: '{}',
  }), { times: 1 });
  await arrived(page);
  await page.locator('.ask-row input, .ask-row textarea').fill('Hi');
  await action(page).click();
  await expect(page.getByRole('button', { name: /Retry in/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Retry live' })).toBeEnabled({ timeout: 9000 });
});

test('Zee introduces himself and remembers his origin offline', async ({ page }) => {
  await arrived(page);
  await expect(page.locator('.bubble-creature').first()).toContainText('I’m Zee');
  await page.locator('.ask-row input, .ask-row textarea').fill('Where are you from?');
  await action(page).click();
  await expect(reply(page)).toContainText('Zetara');
});

test('Stop cuts a reply short, keeps what was written, and hands Send back', async ({ page }) => {
  await arrived(page);
  await page.getByRole('button', { name: STARTER }).click();
  await expect(page.getByRole('button', { name: 'Stop answering' })).toBeVisible();

  // Let him write a little, and type the next question meanwhile.
  await expect.poll(async () => (await reply(page).locator('p').first().innerText()).length).toBeGreaterThan(8);
  await page.getByLabel('Ask').fill('How do I reach him?');
  await page.getByRole('button', { name: 'Stop answering' }).click();

  const kept = await reply(page).locator('p').first().innerText();
  expect(kept.endsWith('…')).toBe(true);
  expect(kept.slice(0, -1).slice(0, PREFIX.length)).toBe(PREFIX.slice(0, kept.length - 1));
  await expect(reply(page).locator('.bubble-note')).toHaveText('Stopped');
  await expect(page.locator('.creature-bob')).toHaveAttribute('data-mood', 'idle');
  await expect(action(page)).toHaveText('Send');

  // Stopping didn't send the draft; Send does.
  await expect(page.locator('.bubble-you')).toHaveCount(1);
  await expect(page.getByLabel('Ask')).toHaveValue('How do I reach him?');
  await action(page).click();
  await expect(page.locator('.bubble-you')).toHaveCount(2);
  await expect(page.locator('.creature-bob')).toHaveAttribute('data-mood', 'idle', { timeout: 10_000 });
  await expect(page.locator('.bubble-creature').last()).toContainText('email John');
});

test('Escape stops him while he is still thinking, before any reply', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sandbox');
  const ask = page.getByLabel('Ask');
  await ask.fill('What is he working on?');
  await ask.press('Enter');
  await expect(page.locator('.creature-bob')).toHaveAttribute('data-mood', 'think');
  await ask.press('Escape');
  await expect(page.locator('.creature-bob')).toHaveAttribute('data-mood', 'idle');
  await expect(action(page)).toHaveText('Send');
  await expect(page.locator('p.sr-only[aria-live]')).toHaveText('Stopped.');

  // An empty stopped reply, with Retry, which asks the same question again.
  await expect(page.locator('.bubble-creature')).toHaveCount(2);
  await expect(reply(page).locator('.bubble-note')).toHaveText('Stopped');
  await reply(page).getByRole('button', { name: 'Retry' }).click();
  await expect(ask).toBeFocused();
  await expect(page.locator('.creature-bob')).toHaveAttribute('data-mood', 'idle', { timeout: 10_000 });
  await expect(page.locator('.bubble-you')).toHaveCount(1);
  await expect(page.locator('.bubble-creature')).toHaveCount(2);
  await expect(reply(page)).toContainText('Bank of New York');
  await expect(reply(page).locator('.bubble-note')).toHaveText('Offline · Saved answer');
});

test('a dropped reply offers Retry, and Retry asks again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sent: unknown[] = [];
  await page.route('**/api/creature', (route) => {
    sent.push(route.request().postDataJSON());
    return sent.length === 1
      ? route.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"upstream error"}' })
      : route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: 'He designs workflows for advisors. [About](/about)' });
  });
  await page.goto('/sandbox');
  await page.getByRole('button', { name: 'What is he working on?' }).click();

  await expect(reply(page)).toContainText('I lost the signal');
  await expect(reply(page).locator('.bubble-note')).toHaveCount(0);
  await reply(page).getByRole('button', { name: 'Retry' }).click();

  await expect(reply(page)).toContainText('He designs workflows for advisors.');
  await expect(reply(page).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
  await expect(page.locator('.bubble-you')).toHaveCount(1);
  // Retry sent the same question, without the dropped reply.
  expect(sent).toEqual([
    { messages: [{ role: 'user', content: 'What is he working on?' }] },
    { messages: [{ role: 'user', content: 'What is he working on?' }] },
  ]);
});

test('Retry shows only on the latest reply', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/creature', (route) => route.fulfill({ status: 502, body: '' }));
  await page.goto('/sandbox');
  await page.getByRole('button', { name: 'What is he working on?' }).click();
  await expect(reply(page).getByRole('button', { name: 'Retry' })).toBeVisible();
  await page.getByRole('button', { name: 'How do I reach him?' }).click();
  await expect(page.locator('.bubble-creature')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(1);
  await expect(page.locator('.bubble-creature').last().getByRole('button', { name: 'Retry' })).toBeVisible();
});

test.describe('memory across pages', () => {
  test('the conversation survives another page and a reload, until Start over', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/sandbox');
    await page.getByRole('button', { name: 'What has he written?' }).click();
    await expect(reply(page)).toContainText('Design Thinker');

    await page.getByRole('link', { name: 'Labs' }).first().click();
    await expect(page).toHaveURL(/\/labs/);
    await page.goto('/sandbox');
    await expect(page.locator('.bubble-you')).toHaveText('What has he written?');
    await expect(reply(page)).toContainText('Design Thinker');
    await expect(reply(page).getByRole('link', { name: 'Read the essay' })).toBeVisible();

    await page.reload();
    await expect(page.locator('.bubble-creature')).toHaveCount(2);

    // The conversation he remembers goes with the next question.
    let sent: { messages: { role: string; content: string }[] } | null = null;
    await page.route('**/api/creature', (route) => {
      sent = route.request().postDataJSON();
      return route.fulfill({ status: 503, body: '' });
    });
    await page.getByRole('button', { name: 'How do I reach him?' }).click();
    await expect(page.locator('.bubble-creature')).toHaveCount(3);
    expect(sent!.messages.map((m) => m.content)).toEqual([
      'What has he written?',
      expect.stringContaining('Design Thinker'),
      'How do I reach him?',
    ]);

    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(page.locator('.bubble')).toHaveCount(1);
    await expect(page.getByLabel('Ask')).toBeFocused();
    await expect(page.getByRole('button', { name: 'Start over' })).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.bubble')).toHaveCount(1);
  });

  test('leaving mid-reply leaves an Interrupted reply to retry', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // Hold the answer, so he's still thinking when the visitor leaves.
    await page.route('**/api/creature', () => {});
    await page.goto('/sandbox');
    await page.getByRole('button', { name: 'What is he working on?' }).click();
    await expect(page.locator('.creature-bob')).toHaveAttribute('data-mood', 'think');
    await page.goto('/labs');
    await page.unroute('**/api/creature');

    await page.goto('/sandbox');
    await expect(reply(page).locator('.bubble-note')).toHaveText('Interrupted');
    await reply(page).getByRole('button', { name: 'Retry' }).click();
    await expect(reply(page)).toContainText('Bank of New York');
    await expect(page.locator('.bubble-you')).toHaveCount(1);
  });

  test('the saucer brings him once per session', async ({ page }) => {
    await arrived(page);
    await page.goto('/labs');
    await page.goto('/sandbox');
    await expect(page.locator('.creature-rig')).toHaveAttribute('data-visit', 'here', { timeout: 1500 });

    await page.getByRole('button', { name: 'Send him off' }).click();
    await expect(page.locator('.creature-rig')).toHaveAttribute('data-visit', 'gone', { timeout: 20_000 });
    await page.reload();
    await expect(page.getByRole('button', { name: 'Bring him back' })).toBeVisible();
  });
});
