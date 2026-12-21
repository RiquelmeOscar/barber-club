import { expect, type Page } from '@playwright/test';

/** Signs in with one of the demo profiles of barberia-a ("Dueño" or "Barbero"). */
export async function signIn(page: Page, role: 'Dueño' | 'Barbero') {
  await page.goto('login');
  const email = role === 'Dueño' ? 'owner-a@example.test' : 'barber-a@example.test';
  await page.getByRole('button', { name: `${role}, entrar como ${email}` }).click();
  await expect(page).toHaveURL(/\/panel\/barberia-a/);
}

/** Opens a customer from the cashier search. */
export async function openCustomer(page: Page, query: string, name: string) {
  await page.getByRole('searchbox').fill(query);
  await page.getByRole('link', { name: new RegExp(`^${name}`) }).click();
  await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
}
