import { expect, test, type Page } from '@playwright/test';

async function abrir(page: Page, dia = '2026-12-26') {
  await page.clock.setFixedTime(new Date(`${dia}T10:00:00Z`));
  await page.goto('/');
}
const visibles = (page: Page) => page.locator('.plaza:visible');
const resumen = (page: Page) => page.getByRole('status');
const plaza = (page: Page, texto: string) => page.locator('.plaza').filter({ hasText: texto });
const guardar = (page: Page, texto: string) =>
  plaza(page, texto).getByRole('button', { name: 'Guardar' }).click();
const ver = (page: Page) => page.getByRole('button', { name: /^Ver guardadas/ });

test('se guardan, se ven juntas aunque no encajen y siguen al volver', async ({ page }) => {
  await abrir(page);
  await expect(ver(page)).toBeHidden();
  await guardar(page, 'peón/a operario/a');
  await guardar(page, 'Medio Ambiente');
  await expect(plaza(page, 'Medio Ambiente').getByRole('button')).toHaveText('Guardada');
  await expect(ver(page)).toHaveText('Ver guardadas (2)');

  await page.getByLabel('Mis estudios').selectOption({ label: 'Estudios básicos' });
  await expect(plaza(page, 'Medio Ambiente')).toBeHidden();
  await page.reload();
  await ver(page).click();
  await expect(resumen(page)).toHaveText('Guardadas: 2');
  await expect(visibles(page)).toHaveCount(2);
  await expect(visibles(page).first()).toContainText('peón/a operario/a');

  await page.getByRole('button', { name: 'Volver a la lista' }).click();
  await expect(plaza(page, 'Medio Ambiente')).toBeHidden();
  await expect(resumen(page)).toContainText('Encajan:');
});

test('al quitarla desaparece de las guardadas y el foco no se pierde', async ({ page }) => {
  await abrir(page);
  await guardar(page, 'peón/a operario/a');
  await ver(page).click();
  await visibles(page).getByRole('button', { name: 'Guardada' }).click();
  await expect(visibles(page)).toHaveCount(0);
  await expect(resumen(page)).toHaveText('No tienes plazas guardadas.');
  const volver = page.getByRole('button', { name: 'Volver a la lista' });
  await expect(volver).toBeFocused();
  await volver.click();
  await expect(visibles(page)).toHaveCount(10);
  await expect(ver(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('la que cierra sigue entre las guardadas, al final, hasta que se quita', async ({ page }) => {
  await abrir(page);
  await guardar(page, 'preparador/a laboral'); // Cierra el 29 de diciembre.
  await guardar(page, 'peón/a operario/a');
  await abrir(page, '2026-12-31');
  await expect(plaza(page, 'preparador/a laboral')).toBeHidden();
  await ver(page).click();
  await expect(visibles(page)).toHaveCount(2);
  await expect(visibles(page).last()).toContainText('preparador/a laboral');
  await expect(visibles(page).last()).toContainText('Plazo cerrado');
});

test('la que ya no está en los datos se muestra con lo guardado, como texto', async ({ page }) => {
  const fuentes = [{ fuente: 'ivap', url: 'https://www.ivap.euskadi.eus/antigua' }];
  const antigua = { titulo: '<img src=x>Antigua', organismo: 'BBK', fin: '2026-11-30', fuentes };
  const retirada = {
    ...antigua,
    titulo: 'Retirada',
    fin: '2027-01-30',
    fuentes: [{ fuente: 'gazteaukera', url: 'https://www.gazteaukera.euskadi.eus/retirada' }],
  };
  await page.addInitScript(
    (lista) => {
      localStorage.setItem('deialdi-guardadas', lista);
    },
    JSON.stringify([antigua, retirada]),
  );
  await abrir(page);
  await expect(visibles(page)).toHaveCount(10);
  await ver(page).click();
  await expect(visibles(page)).toHaveCount(2);
  await expect(visibles(page).first()).toContainText('Ya no aparece en la fuente');
  await expect(visibles(page).last()).toContainText('<img src=x>Antigua');
  await expect(visibles(page).last()).toContainText('30 nov');
  await expect(visibles(page).last()).toContainText('Plazo cerrado');
  await expect(page.getByRole('link', { name: 'Ficha en IVAP' }).last()).toHaveAttribute(
    'href',
    'https://www.ivap.euskadi.eus/antigua',
  );
  await page.getByRole('button', { name: 'Volver a la lista' }).click();
  await expect(visibles(page)).toHaveCount(10);
});

test('al abrir la web se pone al día el plazo de lo guardado', async ({ page }) => {
  await abrir(page);
  await guardar(page, 'peón/a operario/a');
  const plazo = () =>
    page.evaluate(
      () => /"fin":"([^"]+)"/.exec(localStorage.getItem('deialdi-guardadas') ?? '')?.[1],
    );
  expect(await plazo()).toBe('2027-01-08');
  await page.evaluate(() => {
    const antes = localStorage.getItem('deialdi-guardadas') ?? '';
    localStorage.setItem('deialdi-guardadas', antes.replace('2027-01-08', '2026-12-20'));
  });
  await page.reload();
  await expect(ver(page)).toBeVisible();
  expect(await plazo()).toBe('2027-01-08');
});

test('si el navegador no deja guardar, avisa', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('lleno');
    };
  });
  await abrir(page);
  await guardar(page, 'peón/a operario/a');
  await guardar(page, 'Medio Ambiente');
  await expect(page.getByRole('alert')).toContainText('no deja guardar');
  await expect(ver(page)).toHaveText('Ver guardadas (2)');
});

test('en euskera también se ven las guardadas', async ({ page }) => {
  await abrir(page);
  await guardar(page, 'peón/a operario/a');
  await page.goto('/eu/');
  await page.getByRole('button', { name: 'Ikusi gordetakoak (1)' }).click();
  await expect(visibles(page)).toHaveCount(1);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('no hay botones que no harían nada', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main .resultados button:visible')).toHaveCount(0);
  });
});
