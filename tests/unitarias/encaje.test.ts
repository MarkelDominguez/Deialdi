import { describe, expect, it } from 'vitest';
import type { NivelEstudios, NivelEuskera, Zona } from '../../src/datos/tipos.ts';
import {
  encaje,
  hayFiltros,
  leerPerfil,
  PERFIL_VACIO,
  plazoEn,
  type DatosFiltro,
  type Perfil,
} from '../../src/filtro/encaje.ts';

const plaza = (cambios: Partial<DatosFiltro> = {}): DatosFiltro => ({
  estudios: ['fp-superior'],
  euskera: { estado: 'exigido', niveles: ['B2'] },
  zona: 'bizkaia',
  inicio: null,
  fin: null,
  ...cambios,
});
const perfil = (cambios: Partial<Perfil>): Perfil => ({ ...PERFIL_VACIO, ...cambios });

describe('encaje', () => {
  it('sin filtros encaja todo', () => {
    expect(encaje(plaza({ estudios: [], zona: 'sin-confirmar' }), PERFIL_VACIO)).toBe('si');
    expect(hayFiltros(PERFIL_VACIO)).toBe(false);
  });

  it.each<[NivelEstudios[], Perfil['estudios'], string]>([
    [['fp-superior'], 'fp-superior', 'si'],
    [['fp-superior'], 'universitarios', 'si'],
    [['fp-superior'], 'bachiller-fp-media', 'no'],
    [['universitarios', 'fp-superior'], 'fp-superior', 'si'],
    [['basicos'], 'basicos', 'si'],
    [[], 'basicos', 'duda'],
  ])('estudios %j con %s: %s', (estudios, mios, esperado) => {
    expect(encaje(plaza({ estudios }), perfil({ estudios: mios }))).toBe(esperado);
  });

  it.each<[DatosFiltro['euskera']['estado'], NivelEuskera[], Perfil['euskera'], string]>([
    ['exigido', ['C1'], 'C1', 'si'],
    ['exigido', ['C1'], 'B2', 'no'],
    ['exigido', ['C1'], 'ninguno', 'no'],
    ['exigido', ['C1', 'C2'], 'C1', 'si'],
    ['exigido', [], 'C2', 'duda'],
    ['no-exigido', ['C1'], 'ninguno', 'si'],
    ['segun-plaza', ['C1'], 'ninguno', 'duda'],
    ['segun-plaza', ['C1'], 'C1', 'si'],
    ['sin-confirmar', ['C1'], 'B1', 'duda'],
    ['sin-confirmar', ['C1'], 'C2', 'si'],
    ['sin-confirmar', [], 'ninguno', 'duda'],
  ])('euskera %s %j con %s: %s', (estado, niveles, euskera, esperado) => {
    expect(encaje(plaza({ euskera: { estado, niveles } }), perfil({ euskera }))).toBe(esperado);
  });

  it.each<[Zona, string]>([
    ['bizkaia', 'si'],
    ['araba', 'si'],
    ['gipuzkoa', 'no'],
    ['euskadi', 'duda'],
    ['sin-confirmar', 'duda'],
  ])('zona %s buscando en Bizkaia y Araba: %s', (zona, esperado) => {
    expect(encaje(plaza({ zona }), perfil({ zonas: ['bizkaia', 'araba'] }))).toBe(esperado);
  });

  it.each<[string, Partial<DatosFiltro>, Partial<Perfil>, string]>([
    ['con zona, se oculta aparte', {}, { zonas: ['araba'] }, 'estatal-oculta'],
    ['con zona y casilla, es dudosa', {}, { zonas: ['araba'], estatales: true }, 'duda'],
    ['sin zona, no se oculta', {}, { estudios: 'universitarios' }, 'si'],
    [
      'si no encaja por estudios, cuenta como «no»',
      { estudios: ['universitarios'] },
      { zonas: ['araba'], estudios: 'eso' },
      'no',
    ],
    ['otra sin destino concreto no se oculta', { zona: 'euskadi' }, { zonas: ['araba'] }, 'duda'],
  ])('plaza estatal: %s', (_, cambios, mio, esperado) => {
    expect(encaje(plaza({ zona: 'estatal', ...cambios }), perfil(mio))).toBe(esperado);
  });

  it('incluir las estatales no es un filtro por sí solo', () => {
    expect(hayFiltros(perfil({ estatales: true }))).toBe(false);
  });

  it('un «no» seguro pesa más que una duda, y una duda más que un sí', () => {
    const p = perfil({ estudios: 'universitarios', zonas: ['araba'] });
    expect(encaje(plaza({ estudios: [], zona: 'gipuzkoa' }), p)).toBe('no');
    expect(encaje(plaza({ zona: 'euskadi' }), p)).toBe('duda');
  });
});

describe('leerPerfil', () => {
  it('recupera un perfil guardado', () => {
    const p: Perfil = { estudios: 'eso', euskera: 'C1', zonas: ['araba'], estatales: true };
    expect(leerPerfil(JSON.stringify(p))).toEqual(p);
  });
  it('un perfil guardado antes de existir la casilla no incluye las estatales', () => {
    const antiguo = '{"estudios":"eso","euskera":"","zonas":["araba"]}';
    expect(leerPerfil(antiguo)).toEqual(perfil({ estudios: 'eso', zonas: ['araba'] }));
  });
  it.each([
    null,
    '',
    '{',
    'null',
    '[]',
    '5',
    '{"estudios":"x","euskera":1,"zonas":"araba","estatales":"si"}',
  ])('ignora lo que no vale: %s', (guardado) => {
    expect(leerPerfil(guardado)).toEqual(PERFIL_VACIO);
  });
});

describe('plazoEn', () => {
  it.each([
    ['2026-12-01', '2026-12-26', { tipo: 'abierto', dias: 0 }],
    ['2026-12-01', '2026-12-27', { tipo: 'abierto', dias: 1 }],
    [null, '2027-01-05', { tipo: 'abierto', dias: 10 }],
    ['2026-12-26', '2026-12-30', { tipo: 'abierto', dias: 4 }],
    ['2026-12-27', '2026-12-30', { tipo: 'sin-abrir' }],
    ['2026-12-01', '2026-12-25', { tipo: 'cerrado' }],
    [null, null, { tipo: 'sin-confirmar' }],
  ])('de %s a %s', (inicio, fin, esperado) => {
    expect(plazoEn('2026-12-26', inicio, fin)).toEqual(esperado);
  });

  it('cuenta bien los días al cambiar la hora en marzo', () => {
    expect(plazoEn('2027-03-27', null, '2027-03-29')).toEqual({ tipo: 'abierto', dias: 2 });
  });
});
