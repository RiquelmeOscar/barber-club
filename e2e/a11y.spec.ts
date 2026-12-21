import { expect, test } from '@playwright/test';

test.describe('accessibility', () => {
  for (const [scheme, color] of [['light', 'rgb(86, 103, 138)'], ['dark', 'rgb(151, 170, 199)']] as const) {
    test(`placeholders use the muted token (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('b/barberia-a');
      const input = page.getByLabel('Tu teléfono');
      await expect(input).toBeVisible();
      expect(await input.evaluate((el) => getComputedStyle(el, '::placeholder').color)).toBe(color);
    });
  }

  test('focus ring uses the focus token', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('b/barberia-a');
    await expect(page.getByLabel('Tu teléfono')).toBeVisible();
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus-visible');
    await expect(focused).toHaveCount(1);
    expect(await focused.evaluate((el) => getComputedStyle(el).outlineColor)).toBe('rgb(37, 99, 235)');
  });
});
