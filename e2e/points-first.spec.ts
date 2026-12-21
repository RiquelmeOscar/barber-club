import { expect, test, type Page } from '@playwright/test';

// "Los puntos primero" (design-system/SCREEN_SPECIFICATIONS.md, S2): whoever comes back sees the
// balance before anything else; the phone form only shows on a first visit or after changing phone.
async function lookUp(page: Page, phone: string) {
  await page.goto('b/barberia-a');
  await page.getByLabel('Tu teléfono').fill(phone);
  await page.getByRole('button', { name: 'Ver mis puntos' }).click();
  await expect(page.getByRole('region', { name: 'Tus puntos' })).toBeVisible();
}

test.describe('customer page: points first', () => {
  test('a first visit shows the phone form at the top', async ({ page }) => {
    await page.goto('b/barberia-a');
    await expect(page.getByLabel('Tu teléfono')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Tus puntos' })).toHaveCount(0);
  });

  test('a returning customer sees the points within the first screen and no form', async ({ page }) => {
    await lookUp(page, '11 5555-0102');
    await page.setViewportSize({ width: 360, height: 640 });
    await page.reload();
    const points = page.getByRole('region', { name: 'Tus puntos' });
    await expect(points.getByText('Hola, Martina')).toBeVisible();
    await expect(page.getByLabel('Tu teléfono')).toHaveCount(0);
    const goal = await points.getByText(/^Te faltan/).boundingBox();
    expect(goal!.y + goal!.height).toBeLessThanOrEqual(640);
  });

  test('"Cambiar teléfono" forgets the phone and brings the form back', async ({ page }) => {
    await lookUp(page, '11 5555-0102');
    await page.getByRole('button', { name: '¿No sos Martina? Cambiar teléfono' }).click();
    const field = page.getByLabel('Tu teléfono');
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('');
    await page.reload();
    await expect(page.getByLabel('Tu teléfono')).toBeVisible();
    await expect(page.getByText('Hola, Martina')).toHaveCount(0);
  });
});
