import type { Idioma } from './textos.ts';

/** «30 dic» o «abe. 30». */
export function fechaCorta(iso: string, idioma: Idioma): string {
  return new Intl.DateTimeFormat(idioma, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
    .format(new Date(iso))
    .replace(/\(.*\)/, ''); // El euskera añade el artículo: «abe. 30(a)».
}

export function momento(iso: string, idioma: Idioma): string {
  return new Intl.DateTimeFormat(idioma, {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Europe/Madrid',
  }).format(new Date(iso));
}
