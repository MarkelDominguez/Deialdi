import { describe, expect, it } from 'vitest';
import {
  actualizar,
  alternar,
  estaGuardada,
  leerGuardadas,
  type Guardada,
} from '../../src/filtro/guardadas.ts';

const IVAP = 'https://www.ivap.euskadi.eus/a';
const GAZ = 'https://www.gazteaukera.euskadi.eus/a';
const plaza = (cambios: Partial<Guardada> = {}): Guardada => ({
  titulo: 'Peón',
  organismo: 'Ayuntamiento de Zalla',
  fin: '2027-01-08',
  fuentes: [{ fuente: 'ivap', url: IVAP }],
  ...cambios,
});
const enGaz = plaza({ fuentes: [{ fuente: 'gazteaukera', url: GAZ }] });
const unida = plaza({ fuentes: [...plaza().fuentes, ...enGaz.fuentes] });

describe('guardar y quitar', () => {
  it('guarda, y al repetir quita solo esa', () => {
    const lista = alternar(alternar([], plaza()), enGaz);
    expect(lista).toEqual([plaza(), enGaz]);
    expect(alternar(lista, plaza())).toEqual([enGaz]);
  });

  it('reconoce la plaza aunque ahora venga unida con la otra web', () => {
    expect(estaGuardada([enGaz], unida)).toBe(true);
    expect(estaGuardada([enGaz], plaza())).toBe(false);
    expect(alternar([enGaz], unida)).toEqual([]);
  });
});

describe('actualizar con los datos de hoy', () => {
  it('toma el plazo nuevo y conserva las que ya no están', () => {
    const otra = plaza({ fuentes: [{ fuente: 'ivap', url: `${IVAP}/otra` }] });
    const nueva = plaza({ fin: '2027-02-01' });
    expect(actualizar([plaza(), otra], [nueva])).toEqual([nueva, otra]);
  });

  it('si las dos guardadas ahora son una, queda una', () => {
    expect(actualizar([plaza(), enGaz], [unida])).toEqual([unida]);
  });

  it('si la guardada ahora son dos, conserva las dos', () => {
    expect(actualizar([unida], [plaza(), enGaz])).toEqual([plaza(), enGaz]);
  });

  it('no pierde el título si hoy no se ha podido leer', () => {
    expect(actualizar([plaza()], [plaza({ titulo: null })])).toEqual([plaza()]);
  });
});

describe('leerGuardadas', () => {
  it('recupera lo guardado', () => {
    const lista = [unida, plaza({ titulo: null, fin: null })];
    expect(leerGuardadas(JSON.stringify(lista))).toEqual(lista);
  });

  it.each([null, '', '{', 'null', '{}', '5', '[null, 7, {}]'])('ignora lo dañado: %s', (texto) => {
    expect(leerGuardadas(texto)).toEqual([]);
  });

  it.each([
    ['enlace que ejecuta código', { fuentes: [{ fuente: 'ivap', url: 'javascript:alert(1)' }] }],
    ['enlace a otro sitio', { fuentes: [{ fuente: 'ivap', url: 'https://malo.com/' }] }],
    ['fuente desconocida', { fuentes: [{ fuente: 'otra', url: IVAP }] }],
    ['sin enlaces', { fuentes: [] }],
    ['fecha que no lo es', { fin: 'mañana' }],
    ['título que no es texto', { titulo: 7 }],
  ])('descarta una plaza con %s y conserva las demás', (_, cambios) => {
    const texto = JSON.stringify([{ ...plaza(), ...cambios }, enGaz]);
    expect(leerGuardadas(texto)).toEqual([enGaz]);
  });
});
