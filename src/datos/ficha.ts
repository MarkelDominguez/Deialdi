import { XMLParser } from 'fast-xml-parser';
import { z } from 'zod';
import { numeroDe } from './catalogo.ts';
import { enlacesDeHtml } from './enlaces.ts';
import { aFechaIso } from './fechas.ts';
import { leerEuskera, leerTitulacion } from './requisitos.ts';
import { aTexto } from './texto.ts';
import type { Plaza } from './tipos.ts';
import { leerZona } from './zona.ts';

const lector = new XMLParser({
  parseTagValue: false,
  processEntities: false,
  ignoreAttributes: true,
});
const texto = z.string().default('');
const conNombre = z
  .object({ name: texto })
  .or(z.string().transform((name) => ({ name })))
  .default({ name: '' });

const esquemaFicha = z.object({
  title: texto,
  vacancies: texto,
  endDate: texto,
  organizer: texto,
  group: texto,
  linguistic_profile: texto,
  qualification: texto,
  vacancies_distribution: texto,
  rules: texto,
  region: conNombre,
  territory: conNombre,
  town: conNombre,
});

/** Las fichas declaran ISO-8859-1; windows-1252 lo incluye y añade comillas y rayas. */
export function leerFicha(bytes: Uint8Array) {
  const documento: unknown = lector.parse(new TextDecoder('windows-1252').decode(bytes));
  const { rrhh, gazteaukeraIndexableRRHHPosition } = z
    .object({ rrhh: z.unknown(), gazteaukeraIndexableRRHHPosition: z.unknown() })
    .partial()
    .parse(documento);
  return esquemaFicha.parse(rrhh ?? gazteaukeraIndexableRRHHPosition);
}

/**
 * En Gazteaukera, una ficha sin plazo ni organismo solo trae un título que no es el de su página:
 * las 12 que había el 2026-12-26 llevaban a otra cosa.
 */
export function soloTraeTitulo(plaza: Plaza, bytes: Uint8Array): boolean {
  if (plaza.fuentes[0]?.fuente !== 'gazteaukera' || plaza.fin !== null || plaza.organismo)
    return false;
  const f = leerFicha(bytes);
  return aFechaIso(f.endDate.trim()) === null && aTexto(f.organizer) === '';
}

/** Completa la plaza con su ficha, que es lo que se ve al abrir el enlace: si difieren, manda ella. */
export function completar(plaza: Plaza, bytes: Uint8Array, hoy: string): Plaza {
  const f = leerFicha(bytes);
  const grupo = aTexto(f.group);
  const titulo = aTexto(f.title) || plaza.titulo;
  const fin = aFechaIso(f.endDate.trim()) ?? plaza.fin;
  const zona = leerZona(plaza.organismo, [aTexto(f.territory.name), aTexto(f.region.name)]);
  return {
    ...plaza,
    titulo,
    numeroPlazas: numeroDe(aTexto(f.vacancies), titulo ?? '') ?? plaza.numeroPlazas,
    fin,
    fuentes: plaza.fuentes.map((fuente) => ({ ...fuente, fin })),
    zona: plaza.zona === 'sin-confirmar' ? zona : plaza.zona,
    // «Barakaldo | Diseminado»: la segunda parte es el barrio.
    municipio: plaza.municipio || (aTexto(f.town.name).split('|')[0] ?? '').trim(),
    grupo,
    titulacion: leerTitulacion(aTexto(f.qualification), grupo),
    euskera: leerEuskera(aTexto(f.linguistic_profile), aTexto(f.vacancies_distribution), hoy),
    bases: [...new Set([...plaza.bases, ...enlacesDeHtml(f.rules)])],
  };
}
