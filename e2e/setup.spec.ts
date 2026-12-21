import { expect, test } from '@playwright/test';

// The setup wizard only appears to the owner of a new shop: the admin creates it, the owner accepts
// the invitation (in another tab: sessions are per tab) and lands on step 1.
test('a new owner goes through the five setup steps', async ({ context, page }) => {
  test.setTimeout(90_000);
  await page.goto('login');
  await page.getByRole('button', { name: /^Administrador, entrar como/ }).click();
  await page.waitForURL(/\/admin/);
  await page.goto('admin/nueva');
  await page.getByLabel('Nombre').fill('Barbería Nueva');
  await page.getByLabel('Email del dueño').fill('owner-new@example.test');
  await page.getByRole('button', { name: 'Crear e invitar al dueño' }).click();
  const link = await page.getByRole('link', { name: 'Abrir en otra pestaña' }).getAttribute('href');
  expect(link).toBeTruthy();

  const owner = await context.newPage();
  await owner.goto('login');
  await owner.getByLabel('Tu email').fill('owner-new@example.test');
  await owner.getByRole('button', { name: 'Entrar', exact: true }).click();
  await owner.waitForURL((url) => !url.pathname.endsWith('/login'));
  await owner.goto(link!);
  await owner.getByLabel('Tu nombre').fill('Nora');
  await owner.getByRole('button', { name: 'Aceptar invitación' }).click();

  for (const [n, title] of ['Tu barbería', 'Reglas de puntos', 'Premios', 'Servicios y precios'].entries()) {
    await expect(owner.getByText(`Paso ${n + 1} de 5`)).toBeVisible();
    await expect(owner.getByRole('heading', { name: title, level: 2 })).toBeVisible();
    await owner.getByRole('button', { name: 'Siguiente' }).click();
  }
  await expect(owner.getByRole('heading', { name: 'Equipo', level: 2 })).toBeVisible();
  await owner.getByRole('button', { name: 'Terminar y ver la tarjeta' }).click();
  await expect(owner).toHaveURL(/\/tarjeta\/barberia-nueva/);
});
