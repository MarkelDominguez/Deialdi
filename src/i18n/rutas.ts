import type { Idioma } from './textos';

/** Devuelve la misma página en otro idioma: «/» ↔ «/eu/». */
export function rutaEnIdioma(ruta: string, idioma: Idioma): string {
  const sinPrefijo = ruta.replace(/^\/eu(?=\/|$)/, '') || '/';
  return idioma === 'eu' ? `/eu${sinPrefijo}` : sinPrefijo;
}
