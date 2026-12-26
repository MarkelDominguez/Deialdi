import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const ruta of ['/', '/eu/']) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${ruta} sin fallos de accesibilidad en modo ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(ruta);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
  }
}
