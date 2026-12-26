import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let salida: string;

beforeAll(() => {
  salida = mkdtempSync(join(tmpdir(), 'deialdi-'));
  execFileSync('npx', ['astro', 'build', '--outDir', salida], {
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', NODE_ENV: 'production' },
    stdio: 'pipe',
  });
}, 60_000);

afterAll(() => rmSync(salida, { recursive: true, force: true }));

describe('web generada', () => {
  it.each([
    ['index.html', 'es', '/eu/', 'Todavía no hay convocatorias'],
    ['eu/index.html', 'eu', '/', 'Oraindik ez dago deialdirik'],
  ])('%s está en su idioma y enlaza al otro', (archivo, idioma, otraRuta, texto) => {
    const html = readFileSync(join(salida, archivo), 'utf8');
    expect(html).toContain(`<html lang="${idioma}"`);
    expect(html).toContain(`href="${otraRuta}"`);
    expect(html).toContain(texto);
  });
});
