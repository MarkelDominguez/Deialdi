import { expect, test, type Page } from '@playwright/test';

// Las plazas salen de tests/datos/convocatorias.json, así que el día también se fija.
async function abrir(page: Page, ruta = '/', dia = '2026-12-26') {
  await page.clock.setFixedTime(new Date(`${dia}T10:00:00Z`));
  await page.goto(ruta);
}

const visibles = (page: Page) => page.locator('.plaza:visible');
const resumen = (page: Page) => page.getByRole('status');

async function filtrar(page: Page) {
  await page.getByLabel('Mis estudios').selectOption({ label: 'Universitarios' });
  await page.getByLabel('Mi euskera').selectOption('B2');
  await page.getByLabel('Bizkaia').check();
}

test('sin filtros se ven todas, primero la que antes cierra', async ({ page }) => {
  await abrir(page);
  await expect(resumen(page)).toHaveText('10 convocatorias');
  await expect(visibles(page)).toHaveCount(10);
  await expect(visibles(page).first()).toContainText('preparador/a laboral');
  await expect(visibles(page).last()).toContainText('Plazo sin confirmar');
});

test('filtrar separa las que encajan, las dudosas y oculta las demás', async ({ page }) => {
  await abrir(page);
  await filtrar(page);
  await expect(resumen(page)).toHaveText(
    'Encajan: 1. Podrían encajar: 3. Estatales ocultas: 1. No encajan y no se muestran: 5.',
  );
  const encajan = page.getByRole('region', { name: 'Encajan con tu perfil' });
  await expect(encajan.locator('.plaza:visible')).toHaveCount(1);
  await expect(encajan).toContainText('peón/a operario/a');
  const dudosas = page.getByRole('region', { name: 'Podrían encajar' });
  await expect(dudosas.locator('.plaza:visible')).toHaveCount(3);
  await expect(page.getByText('Red Sanitaria Militar')).toBeHidden();
});

test('la casilla de estatales sale al elegir zona, las muestra y se recuerda', async ({ page }) => {
  await abrir(page);
  const casilla = page.getByLabel('Incluir plazas estatales');
  const estatal = page.getByText('Red Sanitaria Militar');
  await expect(casilla).toBeHidden();
  await page.getByLabel('Mis estudios').selectOption({ label: 'Universitarios' });
  await expect(casilla).toBeHidden();
  await expect(estatal).toBeVisible();

  await page.getByLabel('Bizkaia').check();
  await expect(casilla).not.toBeChecked();
  await expect(estatal).toBeHidden();
  await expect(resumen(page)).toContainText('Estatales ocultas: 1.');

  await casilla.check();
  await expect(estatal).toBeVisible();
  await expect(resumen(page)).not.toContainText('Estatales');
  await page.reload();
  await expect(estatal).toBeVisible();
  await expect(page.locator('#perfil-resumen')).toHaveText('Universitarios, Bizkaia, estatales');
});

test('el perfil se recuerda al volver y al cambiar de idioma, y se puede borrar', async ({
  page,
}) => {
  await abrir(page);
  await filtrar(page);
  await page.reload();
  await expect(visibles(page)).toHaveCount(4);
  await expect(page.locator('#perfil-resumen')).toHaveText('Universitarios, Euskera B2, Bizkaia');

  await page.getByRole('link', { name: 'Euskara' }).click();
  await expect(page.getByRole('region', { name: 'Zure profilarekin bat datoz' })).toBeVisible();
  await expect(visibles(page)).toHaveCount(4);

  const boton = page.getByRole('button', { name: 'Kendu iragazkiak' });
  if (!(await boton.isVisible())) await page.locator('#perfil > summary').click();
  await boton.click();
  await expect(visibles(page)).toHaveCount(10);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('cuenta los días desde hoy y quita lo que ya ha cerrado', async ({ page }) => {
  await abrir(page, '/', '2026-12-31');
  await expect(resumen(page)).toHaveText('9 convocatorias');
  await expect(page.getByText('preparador/a laboral')).toBeHidden();
  const electricista = visibles(page).filter({ hasText: 'electricista' }).last();
  await expect(electricista).toContainText('Último día');
  await expect(visibles(page).filter({ hasText: 'Medio Ambiente' })).toContainText(
    'Se abre el 7 ene',
  );
});

test('avisa si las fuentes dan plazos distintos y enlaza a las dos', async ({ page }) => {
  await abrir(page);
  const plaza = visibles(page).filter({ hasText: 'Recursos Humanos' });
  await expect(plaza).toContainText('IVAP: 5 ene; Gazteaukera: 9 ene');
  for (const fuente of ['IVAP', 'Gazteaukera']) {
    await expect(plaza.getByRole('link', { name: `Ficha en ${fuente}` })).toHaveAttribute(
      'href',
      /^https:\/\/www\.(ivap|gazteaukera)\.euskadi\.eus\//,
    );
  }
});

test('el HTML que venga en los datos se muestra como texto', async ({ page }) => {
  await abrir(page);
  await expect(page.getByText('<img src=x onerror=alert(1)>')).toBeVisible();
  await expect(page.locator('main img')).toHaveCount(0);
});

test('nada se sale de la pantalla en un móvil estrecho', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await abrir(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('un perfil guardado dañado no rompe la página', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('deialdi-perfil', '{"zonas":7'));
  await abrir(page);
  await expect(visibles(page)).toHaveCount(10);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('se ve la lista completa con sus fechas', async ({ page }) => {
    await page.goto('/');
    await expect(visibles(page)).toHaveCount(10);
    await expect(visibles(page).first()).toContainText('29 dic');
    await expect(page.locator('noscript p')).toBeVisible();
  });
});
