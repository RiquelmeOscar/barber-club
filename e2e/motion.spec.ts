import { expect, test } from '@playwright/test';
import { openCustomer, signIn } from './helpers.ts';

// ANIMATION_GUIDELINES.md: motion answers the touch, is short, and switches off with reduced motion.
test.describe('motion', () => {
  test('buttons answer the touch quickly', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await signIn(page, 'Barbero');
    const duration = await page.locator('.btn').first().evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration.split(', ')).toContain('0.12s');
  });

  test('the new balance shows at once and is highlighted', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await signIn(page, 'Barbero');
    await openCustomer(page, 'Martina', 'Martina');
    await page.getByRole('button', { name: /^Corte realizado/ }).click();
    const balance = page.locator('.cust-top .pts span');
    await expect(balance).toHaveText('60', { timeout: 3000 });
    await expect(balance).toHaveClass(/fresh/);
  });

  test('reduced motion turns every transition off', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await signIn(page, 'Barbero');
    const durations = await page.evaluate(() =>
      [...document.querySelectorAll('.btn, .toast, .menu a')].map((el) => getComputedStyle(el).transitionDuration),
    );
    expect(durations.length).toBeGreaterThan(0);
    for (const d of durations) expect(d.split(', ').every((part) => part === '0s')).toBe(true);
  });
});
