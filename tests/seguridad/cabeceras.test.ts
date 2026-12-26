import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Revisa la web ya compilada en dist/.
describe('protecciones de la web', () => {
  it.each(['dist/index.html', 'dist/eu/index.html'])('%s limita lo que se ejecuta', (archivo) => {
    const html = readFileSync(archivo, 'utf8');
    const csp = /<meta http-equiv="content-security-policy" content="([^"]+)"/i.exec(html)?.[1];
    expect(csp).toBeDefined();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain('script-src');
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  });

  it('publica las cabeceras de seguridad', () => {
    const cabeceras = readFileSync('dist/_headers', 'utf8');
    expect(cabeceras).toMatch(/^\/\*$/m);
    expect(cabeceras).toContain("frame-ancestors 'none'");
    expect(cabeceras).toContain('X-Content-Type-Options: nosniff');
    expect(cabeceras).toContain('Strict-Transport-Security:');
  });
});
