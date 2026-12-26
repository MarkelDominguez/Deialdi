import { expect, test } from '@playwright/test';

test('se puede pasar de castellano a euskera y volver', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await page.getByRole('link', { name: 'Euskara' }).click();
  await expect(page).toHaveURL('/eu/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'eu');
  await page.getByRole('link', { name: 'Castellano' }).click();
  await expect(page).toHaveURL('/');
});

test('la política de contenido no bloquea nada de la propia web', async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(errores).toEqual([]);
});
