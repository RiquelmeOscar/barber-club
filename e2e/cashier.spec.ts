import { expect, test } from '@playwright/test';
import { addCustomer, openCustomer, signIn } from './helpers.ts';

test.describe('cashier', () => {
  test('adds a haircut to a customer', async ({ page }) => {
    await signIn(page, 'Barbero');
    await openCustomer(page, 'Martina', 'Martina');
    await page.getByRole('button', { name: /^Corte realizado/ }).click();
    await expect(page.getByRole('status').filter({ hasText: /pts para Martina/ })).toBeVisible();
  });

  test('redeems a reward with two touches', async ({ page }) => {
    await signIn(page, 'Dueño');
    await openCustomer(page, 'Joaquín', 'Joaquín');
    await page.getByRole('button', { name: /^Canjear: / }).first().click();
    const confirm = page.getByRole('button', { name: /^Confirmar: / });
    await expect(confirm).toBeVisible();
    // ConfirmButton ignores a second touch within 350 ms (a double tap must not redeem).
    await page.waitForTimeout(400);
    await confirm.click();
    await expect(page.getByRole('status').filter({ hasText: /^Canjeado/ })).toBeVisible();
  });
});

test('a second cut in a row is explained, not a generic failure', async ({ page }) => {
  await signIn(page, 'Barbero');
  await addCustomer(page, '11 5555-0177', 'Tomás');
  await page.getByRole('button', { name: /^Corte realizado/ }).click();
  await expect(page.getByText('Corte registrado.')).toBeVisible();
  await page.goto('panel/barberia-a');
  await openCustomer(page, 'Tom', 'Tomás');
  await page.getByRole('button', { name: /^Corte realizado/ }).click();
  await expect(page.getByRole('alert')).toContainText('Ya se le sumó un corte hace poco');
});
