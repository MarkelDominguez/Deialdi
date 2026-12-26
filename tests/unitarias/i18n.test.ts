import { describe, expect, it } from 'vitest';
import { rutaEnIdioma } from '../../src/i18n/rutas';
import { IDIOMAS, TEXTOS } from '../../src/i18n/textos';

describe('rutaEnIdioma', () => {
  it.each([
    ['/', 'eu', '/eu/'],
    ['/eu/', 'es', '/'],
    ['/eu', 'es', '/'],
    ['/eu/', 'eu', '/eu/'],
    ['/', 'es', '/'],
    ['/plazas/12/', 'eu', '/eu/plazas/12/'],
    ['/eu/plazas/12/', 'es', '/plazas/12/'],
    ['/europa/', 'es', '/europa/'],
    ['/europa/', 'eu', '/eu/europa/'],
  ] as const)('%s en %s es %s', (ruta, idioma, esperada) => {
    expect(rutaEnIdioma(ruta, idioma)).toBe(esperada);
  });
});

describe('TEXTOS', () => {
  it('no deja ningún texto vacío en ningún idioma', () => {
    for (const idioma of IDIOMAS) {
      for (const [clave, texto] of Object.entries(TEXTOS[idioma])) {
        expect(texto.trim(), `${idioma}.${clave}`).not.toBe('');
      }
    }
  });
});
