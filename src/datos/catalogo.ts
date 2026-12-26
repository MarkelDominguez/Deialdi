import { z } from 'zod';
import { enlaceOficial, enlacesDeHtml } from './enlaces.ts';
import { aFechaIso } from './fechas.ts';
import { leerEuskera, leerTitulacion } from './requisitos.ts';
import { aTexto } from './texto.ts';
import type { Fuente, Plaza } from './tipos.ts';
import { leerZona } from './zona.ts';

const fecha = z.string().refine((f) => f === '' || aFechaIso(f) !== null, 'fecha imposible');
const url = z.string().refine((u) => enlaceOficial(u) !== null, 'enlace no oficial');

export const esquemaRegistro = z.object({
  documentName: z.string().min(1).max(1000),
  rrhhStartDate: fecha,
  rrhhEndDate: fecha,
  rrhhSponsor: z.string().max(500),
  rrhhTerritory: z.string().max(200),
  territory: z.string().max(200),
  municipality: z.string().max(200),
  rrhhVacancies: z.string().max(500),
  rrhhRules: z.string().max(20_000),
  rrhhType: z.string().max(200),
  physicalUrl: url,
  dataXML: url,
  metadataXML: url,
});
export type Registro = z.infer<typeof esquemaRegistro>;

export function fuenteDe(registro: Registro): Fuente {
  const servidor = new URL(registro.physicalUrl).hostname;
  if (servidor === 'www.ivap.euskadi.eus') return 'ivap';
  return servidor === 'www.gazteaukera.euskadi.eus' ? 'gazteaukera' : 'euskadi';
}

/** Nombre de la carpeta de la ficha: es lo único que la identifica en la fuente. */
export function carpetaDe(registro: Registro): string {
  return new URL(registro.physicalUrl).pathname.split('/').at(-3) ?? '';
}

export function numeroDe(vacantes: string, titulo: string): number | null {
  const n =
    /^\d+$/.exec(vacantes.trim())?.[0] ??
    /^(\d{1,3}(?:\.\d{3})+|\d+) (?:plaza|puesto|vacante)/.exec(titulo)?.[1];
  return n ? Number(n.replaceAll('.', '')) : null;
}

export function aPlaza(r: Registro, hoy: string): Plaza {
  const organismo = aTexto(r.rrhhSponsor);
  const fuente = fuenteDe(r);
  // En Gazteaukera el nombre del catálogo suele ser el de otra plaza: solo vale el de su página.
  const titulo = fuente === 'gazteaukera' ? null : aTexto(r.documentName);
  const fin = aFechaIso(r.rrhhEndDate);
  return {
    id: `${fuente}-${carpetaDe(r)}`,
    titulo,
    organismo,
    zona: leerZona(organismo, [r.rrhhTerritory, r.territory]),
    municipio: aTexto(r.municipality),
    numeroPlazas: titulo === null ? null : numeroDe(r.rrhhVacancies, titulo),
    tipo: aTexto(r.rrhhType),
    grupo: '',
    inicio: aFechaIso(r.rrhhStartDate),
    fin,
    plazosDistintos: false,
    titulacion: leerTitulacion('', ''),
    euskera: leerEuskera('', '', hoy),
    fuentes: [{ fuente, url: enlaceOficial(r.physicalUrl) ?? r.physicalUrl, fin }],
    bases: enlacesDeHtml(r.rrhhRules),
  };
}
