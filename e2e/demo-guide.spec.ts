import { expect, test } from '@playwright/test';

// Whoever receives the demo link has to find, on the first screen, what to type for each profile,
// and leave every profile with one visible button.
test.describe('demo guide', () => {
  test('the first screen gives the data of each profile, without one-touch sign in', async ({ page }) => {
    await page.goto('./');
    const guide = page.getByRole('region', { name: 'Cómo probar la demo' });
    await expect(guide.getByRole('heading', { name: /Dueño/ })).toBeVisible();
    await expect(guide.getByText('owner-a@example.test')).toBeVisible();
    await expect(guide.getByText('barber-a@example.test')).toBeVisible();
    await expect(guide.getByText('11 5555-0101')).toBeVisible();
    await expect(guide.getByRole('img', { name: /QR/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /entrar como/ })).toHaveCount(0);
    // The email field is already there: no detour through another screen.
    await expect(page.getByLabel('Tu email')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ir a Entrar' })).toHaveCount(0);
  });

  test('the owner types the email on the first screen, works and leaves with one visible button', async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Tu email').fill('owner-a@example.test');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/panel\/barberia-a/);

    const demo = page.getByRole('region', { name: 'Demostración' });
    await expect(demo).toContainText('Dueño');
    await expect(demo).toContainText('Barbería A');
    await demo.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('region', { name: 'Cómo probar la demo' })).toBeVisible();

    await page.goto('panel/barberia-a');
    await expect(page).toHaveURL(/\/login/);
  });

  test('the barber also has the button, and only once', async ({ page }) => {
    await page.goto('login');
    await page.getByLabel('Tu email').fill('barber-a@example.test');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/panel\/barberia-a/);
    await expect(page.getByRole('region', { name: 'Demostración' })).toContainText('Barbero');
    await page.getByRole('button', { name: /Barbería A/ }).click();
    const menu = page.getByRole('dialog', { name: /Menú de/ });
    await expect(menu.getByRole('link', { name: 'Ver como cliente' })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Cerrar sesión' })).toHaveCount(0);
  });

  test('the customer leaves and the next person is asked for a phone again', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'Abrir la página del cliente' }).click();
    await page.getByLabel('Tu teléfono').fill('11 5555-0101');
    await page.getByRole('button', { name: 'Ver mis puntos' }).click();
    await expect(page.getByText('Hola, Lucas')).toBeVisible();

    await page.getByRole('region', { name: 'Demostración' }).getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('region', { name: 'Cómo probar la demo' })).toBeVisible();
    await page.goto('b/barberia-a');
    await expect(page.getByLabel('Tu teléfono')).toHaveValue('');
    await expect(page.getByText('Hola, Lucas')).toHaveCount(0);
  });
});
