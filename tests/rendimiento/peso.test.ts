import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const LIMITE_BYTES = 100_000;

// Peso total de dist/: cota superior de lo que descarga un móvil en la primera visita.
it('la web entera pesa menos de 100 kB', () => {
  const total = readdirSync('dist', { recursive: true, encoding: 'utf8' })
    .map((nombre) => statSync(join('dist', nombre)))
    .filter((s) => s.isFile())
    .reduce((suma, s) => suma + s.size, 0);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThan(LIMITE_BYTES);
});
