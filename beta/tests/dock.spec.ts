import { expect, test } from '@playwright/test';

// The dock: the creature in the corner of every page except /sandbox.

const launcher = (page: import('@playwright/test').Page) => page.locator('.cdock-launch');
const panel = (page: import('@playwright/test').Page) => page.getByRole('dialog', { name: 'Ask about John' });

test('opens from the corner, takes focus, and closes on Escape', async ({ page }) => {
  await page.goto('/labs');
  await expect(launcher(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel(page)).toHaveCount(0);

  await launcher(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(launcher(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(panel(page).getByLabel('Ask')).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(launcher(page)).toBeFocused();
});

test('answers in the dock, and the conversation follows to the full chat', async ({ page }) => {
  await page.goto('/labs');
  await launcher(page).click();
  await panel(page).getByRole('button', { name: 'What has he written?' }).click();
  await expect(panel(page).locator('.bubble-you')).toHaveCount(1);
  await expect(panel(page).locator('.creature-bob')).toHaveAttribute('data-mood', 'idle', { timeout: 15_000 });
  await expect(panel(page).locator('.bubble-creature').nth(1)).toContainText('Design Thinker');

  // Still open on the next page, with the same thread.
  await page.goto('/');
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).locator('.bubble-you')).toHaveCount(1);
  await expect(panel(page).getByLabel('Ask')).not.toBeFocused();

  // The full chat has it too, and there's no dock on that page.
  await panel(page).getByRole('link', { name: 'Open the full chat' }).click();
  await expect(page).toHaveURL(/\/sandbox/);
  await expect(page.locator('.cdock')).toHaveCount(0);
  await expect(page.locator('.bubble-you')).toHaveText(['What has he written?']);
});

test('closed stays closed across pages', async ({ page }) => {
  await page.goto('/labs');
  await launcher(page).click();
  await panel(page).getByRole('button', { name: 'Close the chat' }).click();
  await page.goto('/');
  await expect(launcher(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel(page)).toHaveCount(0);
});
