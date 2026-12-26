import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { cargarConvocatorias } from '../../src/datos/cargar.ts';
import { enlaceOficial } from '../../src/datos/enlaces.ts';

// Revisa dist/ compilada con las convocatorias recién descargadas. La usa la tarea de datos de GitHub.
const { plazas, generado } = cargarConvocatorias('datos/convocatorias.json');
const HORAS_MAXIMAS = 24;
const LIMITE_BYTES = 100_000;

describe('web con los datos reales', () => {
  it('los datos se han descargado en las últimas 24 horas', () => {
    const horas = (Date.now() - Date.parse(generado)) / 3_600_000;
    expect(horas).toBeGreaterThanOrEqual(0);
    expect(horas).toBeLessThan(HORAS_MAXIMAS);
  });

  it.each(['index.html', 'eu/index.html'])('%s trae todas las plazas y pesa poco', (pagina) => {
    const html = readFileSync(`dist/${pagina}`);
    expect(plazas.length).toBeGreaterThan(0);
    expect(html.toString('utf8').match(/<li class="plaza" data-filtro=/g)).toHaveLength(
      plazas.length,
    );
    const recursos = readdirSync('dist/_astro').map((n) => readFileSync(`dist/_astro/${n}`));
    const total = [html, ...recursos].reduce((suma, r) => suma + gzipSync(r).length, 0);
    expect(total).toBeLessThan(LIMITE_BYTES);
  });

  it('cada plaza enlaza a una fuente oficial', () => {
    const malas = plazas.filter(
      (p) => p.fuentes.length === 0 || p.fuentes.some((f) => enlaceOficial(f.url) === null),
    );
    expect(malas.map((p) => p.id)).toEqual([]);
  });
});
