import { expect, test, type Page } from '@playwright/test';

// The preview build has no /api/creature, so he answers from the scripted
// replies: same timing and moods as a live reply, and predictable text.

const STARTER = 'What has he written?';
const FULL = 'Design Thinker is John’s Substack, short essays on design practice and AI. The latest is “Figma isn’t always the starting line.”';

async function arrived(page: Page) {
  await page.goto('/sandbox');
  await expect(page.locator('.creature-rig')).toHaveAttribute('data-visit', 'here', { timeout: 20_000 });
}

const reply = (page: Page) => page.locator('.bubble-creature').nth(1);
const action = (page: Page) => page.locator('.ask-row button');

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
  expect(kept.length).toBeLessThan(FULL.length);
  expect(FULL.startsWith(kept.slice(0, -1))).toBe(true);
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
  await expect(page.locator('.bubble-creature')).toHaveCount(1);
  await expect(page.locator('p.sr-only[aria-live]')).toHaveText('Stopped.');
});
