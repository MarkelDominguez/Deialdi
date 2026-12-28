import { describe, expect, it } from 'vitest';
import { fechaCorta, momento } from '../../src/i18n/fechas';
import { rutaEnIdioma } from '../../src/i18n/rutas';
import { IDIOMAS, TEXTOS, type Idioma } from '../../src/i18n/textos';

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
    const revisar = (valor: unknown, donde: string): void => {
      if (typeof valor === 'object' && valor !== null) {
        for (const [clave, hijo] of Object.entries(valor)) revisar(hijo, `${donde}.${clave}`);
      } else {
        const texto = typeof valor === 'function' ? String(valor(2, 3, 4, 5)) : String(valor);
        expect(texto.trim(), donde).not.toBe('');
        expect(texto, donde).not.toContain('undefined');
      }
    };
    for (const idioma of IDIOMAS) revisar(TEXTOS[idioma], idioma);
  });

  it('solo menciona las estatales ocultas si las hay', () => {
    expect(TEXTOS.es.resumen(1, 2, 3, 4)).toBe(
      'Encajan: 1. Podrían encajar: 2. Estatales ocultas: 4. No encajan y no se muestran: 3.',
    );
    for (const idioma of IDIOMAS) {
      expect(TEXTOS[idioma].resumen(1, 2, 3, 0)).not.toMatch(/estat/i);
    }
  });

  it('distingue el último día y el singular', () => {
    const dias = (idioma: Idioma) =>
      [0, 1, 2].map((d) => TEXTOS[idioma].quedan(d).replaceAll('\u00a0', ' '));
    expect(dias('es')).toEqual(['Último día', 'Queda 1 día', 'Quedan 2 días']);
    expect(dias('eu')).toEqual(['Azken eguna', 'Egun bat geratzen da', '2 egun geratzen dira']);
  });
});

describe('fechas', () => {
  it('muestra el día correcto en los dos idiomas', () => {
    expect(fechaCorta('2026-12-30', 'es')).toBe('30 dic');
    expect(fechaCorta('2026-12-30', 'eu')).toBe('abe. 30');
  });

  it('muestra el momento con la hora de Euskadi', () => {
    expect(momento('2026-12-26T23:30:00Z', 'es')).toMatch(/^27 de diciembre de 2026.*0:30$/);
  });
});
