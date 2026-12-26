import { describe, expect, it } from 'vitest';
import { enlaceOficial, enlacesDeHtml } from '../../src/datos/enlaces.ts';
import { aFechaIso, diaEnEuskadi } from '../../src/datos/fechas.ts';
import { aTexto } from '../../src/datos/texto.ts';
import { leerZona } from '../../src/datos/zona.ts';

describe('aTexto', () => {
  it.each([
    [
      '<p>Perfil ling&#252;&#237;stico&#160;1.</p><p><span>&#160;</span></p>',
      'Perfil lingüístico 1.',
    ],
    ['<script>alert(1)</script>Hola', 'alert(1) Hola'],
    ['Biolog&#xED;a &amp; Qu&iacute;mica', 'Biología & Química'],
    ['&Aacute;lava, ense&ntilde;anza y ling&uuml;&iacute;stica', 'Álava, enseñanza y lingüística'],
    ['5.&ordf; planta &ndash; 20&nbsp;&euro;', '5.ª planta – 20 €'],
    ['&noexiste;', '&noexiste;'],
    ['&#0;&#99999999;', '&#0;&#99999999;'],
    ['', ''],
  ])('%s', (html, texto) => {
    expect(aTexto(html)).toBe(texto);
  });
});

describe('fechas', () => {
  it.each([
    ['28/02/2027', '2027-02-28'],
    ['29/02/2028', '2028-02-29'],
    ['30/02/2027', null],
    ['1/2/2027', null],
    ['', null],
  ])('«%s» es %s', (texto, iso) => {
    expect(aFechaIso(texto)).toBe(iso);
  });

  it('usa el día de Euskadi aunque el servidor vaya en UTC', () => {
    expect(diaEnEuskadi(new Date('2026-12-26T23:30:00Z'))).toBe('2026-12-27');
    expect(diaEnEuskadi(new Date('2026-07-01T21:59:00Z'))).toBe('2026-07-01');
  });
});

describe('enlaceOficial', () => {
  it.each([
    [
      '/bopv2/datos/2026/12/2605421a.pdf',
      'https://www.euskadi.eus/bopv2/datos/2026/12/2605421a.pdf',
    ],
    ['https://egoitza.gipuzkoa.eus/a.pdf', 'https://egoitza.gipuzkoa.eus/a.pdf'],
    ['http://www.bizkaia.eus/a.pdf', null],
    ['https://euskadi.eus.malo.com/', null],
    ['https://maloeuskadi.eus/', null],
    ['https://www.euskadi.eus@malo.com/', null],
    ['https://usuario@www.euskadi.eus/', null],
    ['javascript:alert(1)', null],
    ['https://', null],
  ])('%s → %s', (direccion, esperado) => {
    expect(enlaceOficial(direccion)).toBe(esperado);
  });

  it('saca del HTML solo los enlaces oficiales y sin repetir', () => {
    const html =
      '<a href="/a.pdf">A</a><a href="/a.pdf">A</a><a href="javascript:x()">B</a><a href="https://otro.com">C</a>';
    expect(enlacesDeHtml(html)).toEqual(['https://www.euskadi.eus/a.pdf']);
  });
});

describe('leerZona', () => {
  it.each([
    ['Ayuntamiento de Zalla', ['Comunidad Autónoma del País Vasco', 'Bizkaia'], 'bizkaia'],
    ['Ayuntamiento de Valdegovía', ['Álava', ''], 'araba'],
    ['Ayuntamiento de Baztán', ['Comunidad Foral de Navarra', 'Navarra'], 'fuera'],
    ['Ministerio de Defensa', ['Comunidad de Madrid', ''], 'estatal'],
    ['Administración General de la Comunidad Autónoma de Euskadi', ['', ''], 'euskadi'],
    ['UPV', ['', ''], 'sin-confirmar'],
  ])('%s %j → %s', (organismo, territorios, zona) => {
    expect(leerZona(organismo, territorios)).toBe(zona);
  });
});
