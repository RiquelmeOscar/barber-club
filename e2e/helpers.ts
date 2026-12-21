import { expect, type Page } from '@playwright/test';

/** Signs in by typing an email, as a tester of the demo does. */
export async function signInAs(page: Page, email: string) {
  await page.goto('login');
  await page.getByLabel('Tu email').fill(email);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'));
}

/** Signs in with one of the demo profiles of barberia-a ("Dueño" or "Barbero"). */
export async function signIn(page: Page, role: 'Dueño' | 'Barbero') {
  await signInAs(page, role === 'Dueño' ? 'owner-a@example.test' : 'barber-a@example.test');
  await expect(page).toHaveURL(/\/panel\/barberia-a/);
}

/** Opens a customer from the cashier search. */
export async function openCustomer(page: Page, query: string, name: string) {
  await page.getByRole('searchbox').fill(query);
  await page.getByRole('link', { name: new RegExp(`^${name}`) }).click();
  await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
}

/** Signs a new customer up from the cashier (owner or barber already signed in). */
export async function addCustomer(page: Page, phone: string, name: string) {
  await page.getByRole('searchbox').fill(phone);
  await page.getByRole('button', { name: /^Anotar a / }).click();
  await page.getByLabel('Nombre', { exact: true }).fill(name);
  await page.getByRole('checkbox', { name: /guarde su nombre y teléfono/ }).check();
  await page.getByRole('button', { name: /^Anotar en el club/ }).click();
  await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
}
