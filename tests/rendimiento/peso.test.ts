import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { cargarConvocatorias } from '../../src/datos/cargar.ts';
import { compilar, DATOS_DE_PRUEBA } from '../compilar.ts';

const PLAZAS = 400; // El 2026-12-26 había 116.
const LIMITE_BYTES = 100_000;

it(`con ${PLAZAS} plazas, la primera visita descarga menos de 100 kB`, () => {
  const datos = cargarConvocatorias(DATOS_DE_PRUEBA);
  const muchas = Array.from({ length: PLAZAS }, (_, i) => {
    const plaza = datos.plazas[i % datos.plazas.length];
    // Un texto distinto en cada una, para que comprimir no engañe.
    const relleno = Array.from({ length: 12 }, (_, j) =>
      ((i + 1) * (j + 7919) * 104_729).toString(36),
    );
    return { ...plaza, id: `p${i}`, organismo: relleno.join(' ') };
  });
  const carpeta = mkdtempSync(join(tmpdir(), 'deialdi-datos-'));
  const archivo = join(carpeta, 'muchas.json');
  writeFileSync(archivo, JSON.stringify({ ...datos, plazas: muchas }));
  const salida = compilar(archivo);
  try {
    const recursos = readdirSync(join(salida, '_astro')).map((n) => join('_astro', n));
    const total = ['index.html', 'favicon.svg', ...recursos]
      .map((n) => gzipSync(readFileSync(join(salida, n))).length)
      .reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThan(10_000);
    expect(total).toBeLessThan(LIMITE_BYTES);
  } finally {
    rmSync(salida, { recursive: true, force: true });
    rmSync(carpeta, { recursive: true, force: true });
  }
}, 60_000);
