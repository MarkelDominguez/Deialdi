import { normalizar } from './texto.ts';
import type { Zona } from './tipos.ts';

const TERRITORIOS: [Zona, RegExp][] = [
  ['araba', /\b(?:araba|alava)\b/],
  ['bizkaia', /\b(?:bizkaia|vizcaya)\b/],
  ['gipuzkoa', /\b(?:gipuzkoa|guipuzcoa)\b/],
];

/** Decide la zona. «fuera» exige que la fuente nombre otro territorio; sin datos es «sin confirmar». */
export function leerZona(organismo: string, territorios: string[]): Zona {
  const o = normalizar(organismo);
  if (/^ministerio\b/.test(o)) return 'estatal';
  const t = normalizar(territorios.join(' ')).trim();
  for (const [zona, patron] of TERRITORIOS) if (patron.test(t)) return zona;
  if (/pais vasco|euskadi/.test(t)) return 'euskadi';
  if (t) return 'fuera';
  if (/gobierno vasco|comunidad autonoma de euskadi/.test(o)) return 'euskadi';
  return 'sin-confirmar';
}
