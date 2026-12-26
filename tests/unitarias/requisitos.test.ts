import { describe, expect, it } from 'vitest';
import { leerEuskera, leerTitulacion } from '../../src/datos/requisitos.ts';

const HOY = '2026-12-26';

// Textos reales de fichas del IVAP consultadas el 2026-12-26.
describe('leerEuskera', () => {
  it.each([
    ['', 'sin-confirmar', []],
    ['El C1C1.', 'sin-confirmar', ['C1']],
    ['B2/B2.', 'sin-confirmar', ['B2']],
    ['No hay.', 'no-exigido', []],
    ['C1C1 de carácter preceptivo.', 'exigido', ['C1']],
    ['C1 (PL3), con carácter preceptivo.', 'exigido', ['C1']],
    ['Perfil lingüístico C1C1 de carácter no preceptivo.', 'no-exigido', ['C1']],
    ['Perfil lingüístico 1 sin fecha de preceptividad.', 'no-exigido', ['B1']],
    ['Acreditación del perfil lingüístico C2 simétrico de euskera.', 'exigido', ['C2']],
    ['Perfil lingüístico 2 (fecha de preceptividad: 31/08/2013).', 'exigido', ['B2']],
    ['Perfil lingüístico 2 (fecha de preceptividad: 31/08/2027).', 'sin-confirmar', ['B2']],
    [
      'Perfil lingüístico C1C1 de las cuales una (1) tiene carácter preceptivo y una (1) tiene carácter no preceptivo.',
      'segun-plaza',
      ['C1'],
    ],
    [
      'En los puestos objeto de esta convocatoria pueden ser requisitos de provisión los perfiles lingüísticos de euskera 2, 3 y 4.',
      'segun-plaza',
      ['B2', 'C1', 'C2'],
    ],
  ])('«%s» es %s %j', (texto, estado, niveles) => {
    expect(leerEuskera(texto, '', HOY)).toEqual({ estado, niveles, texto });
  });

  it.each([
    [
      'Sin exigencia de perfil lingüístico: 6 Con exigencia de perfil lingüístico 3: 24 Con exigencia de perfil lingüístico 4: 1',
      'segun-plaza',
      ['C1', 'C2'],
    ],
    ['Se convocan 10 plazas con exigencia de perfil lingüístico 3.', 'exigido', ['C1']],
  ])('el reparto «%s» manda sobre el texto general', (reparto, estado, niveles) => {
    const general = 'Pueden ser requisitos los perfiles lingüísticos de euskera 2, 3 y 4.';
    expect(leerEuskera(general, reparto, HOY)).toMatchObject({ estado, niveles });
  });
});

describe('leerTitulacion', () => {
  it.each([
    ['Grado universitario o licenciatura en Derecho.', 'A1', ['universitarios']],
    ['Graduado en Educación Secundaria (E.S.O.) o titulación equivalente.', 'C2', ['eso']],
    ['Estar en posesión del certificado de escolaridad.', '', ['basicos']],
    ['Título de Bachiller o Técnico de grado medio.', 'C1', ['bachiller-fp-media']],
    ['Técnico Superior en Administración.', '', ['fp-superior']],
    // La ficha admite también FP aunque el grupo sea A2.
    [
      'Ingeniero técnico; diplomado universitario; título de 3.º de formación profesional o equivalente.',
      'A2',
      ['universitarios', 'fp-superior'],
    ],
    // Textos reales de Gazteaukera consultados el 2026-12-26.
    ['Título de Educación Secundaria Obligatorio o equivalente', '', ['eso']],
    ['Título de Facultativo/a Especialista o equivalente', '', ['universitarios']],
    ['Bachiller, técnico F.P.2 o equivalente.', '', ['fp-superior', 'bachiller-fp-media']],
    [
      'Título de bachiller, formación profesional de II grado o equivalente',
      '',
      ['fp-superior', 'bachiller-fp-media'],
    ],
    [
      'Grado en Ingeniería. Título habilitante de técnico o técnica superior de prevención de riesgos laborales.',
      '',
      ['universitarios'],
    ],
    ['Las indicadas en las bases.', 'C1', ['bachiller-fp-media']],
    ['Las indicadas en las bases.', '', []],
    ['', '', []],
  ])('«%s» (grupo «%s») admite %j', (texto, grupo, niveles) => {
    expect(leerTitulacion(texto, grupo)).toEqual({ niveles, texto });
  });
});
