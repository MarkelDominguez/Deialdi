import { numeroDe } from './catalogo.ts';
import { aFechaIso } from './fechas.ts';
import { leerTitulacion } from './requisitos.ts';
import { aTexto, normalizar } from './texto.ts';
import type { Plaza } from './tipos.ts';
import { leerZona } from './zona.ts';

const EMPLEO = /\b(?:plazas?|puestos?|vacantes?|bolsas?|empleos?|oposicion(?:es)?|profesor)\b/;

/** Las páginas dicen ser UTF-8, pero el 2026-12-26 su contenido venía en windows-1252. */
function descodificar(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Lee la página de una convocatoria de Gazteaukera. Si ha cambiado de formato, lanza un error. */
export function leerPagina(bytes: Uint8Array) {
  const contenido = descodificar(bytes).split(/<div id=['"]divContenido['"]>/)[1] ?? '';
  const [cabecera = '', ...trozos] = contenido.split(/<div class=['"]bloque\w+['"]>/);
  const titulo = /<h3>(.*?)<\/h3>/s.exec(cabecera)?.[1];

  const apartados = new Map<string, string>();
  for (const trozo of trozos) {
    const partes = /^<div class=['"]cabecera['"]>(.*?)<\/div><div class=['"]info['"]>(.*)/s.exec(
      trozo,
    );
    if (partes) apartados.set(normalizar(aTexto(partes[1] ?? '')), partes[2] ?? '');
  }
  const apartado = (nombre: string): string => {
    const html = apartados.get(nombre);
    if (html === undefined) throw new Error(`la página no tiene el apartado «${nombre}»`);
    return html;
  };

  if (titulo === undefined) throw new Error('la página no tiene el formato esperado');
  return {
    titulo: aTexto(titulo),
    organismo: aTexto(apartado('convoca:')),
    requisitos: aTexto(apartado('requisitos:')),
    fin: aFechaIso(aTexto(apartado('plazo:'))),
    // De más a menos amplio: «Euskadi», «Gipuzkoa», «Ordizia».
    ambito: apartado('ambito:').split(/<\/p>/).map(aTexto),
  };
}

/**
 * Completa la plaza con su página, que es lo que se ve al abrir el enlace: si difieren, manda ella.
 * Devuelve null si el catálogo no da plazo ni organismo y la página no es de un empleo.
 */
export function completarConPagina(plaza: Plaza, bytes: Uint8Array): Plaza | null {
  const p = leerPagina(bytes);
  if (plaza.fin === null && !plaza.organismo && !EMPLEO.test(normalizar(p.titulo))) return null;

  const organismo = p.organismo || plaza.organismo;
  const fin = p.fin ?? plaza.fin;
  return {
    ...plaza,
    titulo: p.titulo || null,
    organismo,
    numeroPlazas: numeroDe('', p.titulo),
    zona: plaza.zona === 'sin-confirmar' ? leerZona(organismo, p.ambito) : plaza.zona,
    // «Beasain - Beasain»: la segunda parte es la localidad.
    municipio: plaza.municipio || (p.ambito[2] ?? '').split(' - ')[0] || '',
    fin,
    fuentes: plaza.fuentes.map((fuente) => ({ ...fuente, fin })),
    // Solo el nivel: no consta que la licencia de los datos cubra el texto de la página.
    titulacion: { ...leerTitulacion(p.requisitos, ''), texto: '' },
  };
}
