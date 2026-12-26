import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const ruta of ['/', '/eu/']) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${ruta} sin fallos de accesibilidad en modo ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.clock.setFixedTime(new Date('2026-12-28T10:00:00Z'));
      await page.goto(ruta);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

      // Con filtros aparecen títulos, avisos y el botón de quitarlos.
      await page.locator('[name=estudios]').selectOption('universitarios');
      await page.locator('[value=bizkaia]').check();
      await page.locator('details:visible summary').last().click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

      await page.locator('.guardar:visible').first().click();
      await page.locator('#ver-guardadas').click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
}

test('se puede filtrar solo con el teclado', async ({ page }) => {
  await page.goto('/');
  const estudios = page.locator('[name=estudios]');
  while (!(await estudios.evaluate((e) => e === document.activeElement))) {
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('ArrowDown');
  await expect(estudios).toHaveValue('basicos');
  await expect(page.getByRole('status')).toContainText('Encajan:');
});
