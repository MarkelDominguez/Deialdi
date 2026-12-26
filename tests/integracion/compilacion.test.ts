import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cargarConvocatorias } from '../../src/datos/cargar.ts';
import { compilar, DATOS_DE_PRUEBA } from '../compilar.ts';

let salida: string;

beforeAll(() => {
  salida = compilar(DATOS_DE_PRUEBA);
}, 60_000);

afterAll(() => rmSync(salida, { recursive: true, force: true }));

describe('web generada', () => {
  it.each([
    ['index.html', 'es', '/eu/', 'Encargado/a electricista', '31 dic'],
    ['eu/index.html', 'eu', '/', 'Encargado/a electricista', 'abe. 31'],
  ])(
    '%s está en su idioma, enlaza al otro y trae las plazas',
    (archivo, idioma, otra, ...textos) => {
      const html = readFileSync(join(salida, archivo), 'utf8');
      expect(html).toContain(`<html lang="${idioma}"`);
      expect(html).toContain(`href="${otra}"`);
      for (const texto of textos) expect(html).toContain(texto);
      expect(html.match(/<li class="plaza" data-filtro=/g)).toHaveLength(10);
    },
  );

  it('cada plaza enlaza a su fuente oficial', () => {
    const html = readFileSync(join(salida, 'index.html'), 'utf8');
    for (const plaza of cargarConvocatorias(DATOS_DE_PRUEBA).plazas) {
      for (const { url } of plaza.fuentes) expect(html).toContain(`href="${url}"`);
    }
  });

  it('sin datos no se genera y dice qué hacer', () => {
    expect(() => cargarConvocatorias('no-existe.json')).toThrow('npm run datos');
  });
});
