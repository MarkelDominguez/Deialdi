import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let carpeta: string;
beforeAll(() => {
  carpeta = mkdtempSync(join(tmpdir(), 'deialdi-comprobar-'));
});
afterAll(() => rmSync(carpeta, { recursive: true, force: true }));

function comprobar(comprobaciones: unknown) {
  const archivo = join(carpeta, 'lista.json');
  writeFileSync(archivo, JSON.stringify({ comprobaciones }));
  const { status, stdout } = spawnSync('node', ['scripts/comprobar.ts', archivo], {
    encoding: 'utf8',
  });
  return { status, stdout };
}

describe('comprobaciones en GitHub', () => {
  it('es correcto si pasan todas y explica las que no aplican', () => {
    const { status, stdout } = comprobar({ a: 'exit 0', b: { no_aplica: 'Sin base de datos.' } });
    expect(status).toBe(0);
    expect(stdout).toContain('✔ a');
    expect(stdout).toContain('– b: no aplica: Sin base de datos.');
  });

  it('falla si falla una, pero ejecuta las demás', () => {
    const { status, stdout } = comprobar({ a: 'exit 3', b: 'exit 0' });
    expect(status).toBe(1);
    expect(stdout).toContain('✘ a');
    expect(stdout).toContain('✔ b');
  });

  it.each([
    ['la orden no existe', { a: 'orden-que-no-existe' }],
    ['no hay ninguna', {}],
    ['ninguna aplica', { a: { no_aplica: 'x' } }],
    ['hay una sin definir', { a: '' }],
  ])('falla si %s', (_, lista) => {
    expect(comprobar(lista).status).toBe(1);
  });
});
