import { expect, test } from '@playwright/test';

test.describe('customer page', () => {
  test('shows the points for a phone and remembers it on the next visit', async ({ page }) => {
    await page.goto('b/barberia-a');
    await page.getByLabel('Tu teléfono').fill('11 5555-0101');
    await page.getByRole('button', { name: 'Ver mis puntos' }).click();
    const points = page.getByRole('region', { name: 'Tus puntos' });
    await expect(points.getByText('Hola, Lucas')).toBeVisible();
    await expect(points.locator('.bigpts span')).toHaveText('45');

    await page.reload();
    await expect(page.getByRole('region', { name: 'Tus puntos' }).locator('.bigpts span')).toHaveText('45');
  });

  test('tells an unknown phone how to join', async ({ page }) => {
    await page.goto('b/barberia-a');
    await page.getByLabel('Tu teléfono').fill('11 5555-0999');
    await page.getByRole('button', { name: 'Ver mis puntos' }).click();
    await expect(page.getByRole('heading', { name: 'Todavía no estás en el club' })).toBeVisible();
  });
});
