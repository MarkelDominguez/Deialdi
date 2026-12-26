import { enlaceOficial } from '../datos/enlaces.ts';
import type { Fuente } from '../datos/tipos.ts';

/** Copia mínima de una plaza guardada: permite mostrarla cuando ya no está en los datos. */
export interface Guardada {
  titulo: string | null;
  organismo: string;
  fin: string | null;
  fuentes: { fuente: Fuente; url: string }[];
}

const FUENTES: readonly unknown[] = ['ivap', 'gazteaukera', 'euskadi'] satisfies Fuente[];

/** La identifica su enlace: el resto puede cambiar, y las dos webs pueden pasar a ir unidas. */
function esLaMisma(a: Guardada, b: Guardada): boolean {
  return a.fuentes.some((x) => b.fuentes.some((y) => x.url === y.url));
}

export function estaGuardada(lista: Guardada[], plaza: Guardada): boolean {
  return lista.some((g) => esLaMisma(g, plaza));
}

export function alternar(lista: Guardada[], plaza: Guardada): Guardada[] {
  return estaGuardada(lista, plaza) ? lista.filter((g) => !esLaMisma(g, plaza)) : [...lista, plaza];
}

/** Pone al día lo guardado con las plazas de hoy y conserva las que ya no están. */
export function actualizar(lista: Guardada[], actuales: Guardada[]): Guardada[] {
  const nuevas = lista.flatMap((g) => {
    const hoy = actuales.filter((a) => esLaMisma(a, g));
    return hoy.length > 0 ? hoy.map((a) => ({ ...a, titulo: a.titulo ?? g.titulo })) : [g];
  });
  return nuevas.filter((g, i) => nuevas.findIndex((otra) => esLaMisma(otra, g)) === i);
}

function esGuardada(dato: unknown): dato is Guardada {
  if (typeof dato !== 'object' || dato === null) return false;
  const { titulo, organismo, fin, fuentes } = dato as Record<string, unknown>;
  return (
    (titulo === null || typeof titulo === 'string') &&
    typeof organismo === 'string' &&
    (fin === null || (typeof fin === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fin))) &&
    Array.isArray(fuentes) &&
    fuentes.length > 0 &&
    fuentes.every(
      (f: { fuente?: unknown; url?: unknown } | null) =>
        FUENTES.includes(f?.fuente) && typeof f?.url === 'string' && enlaceOficial(f.url) === f.url,
    )
  );
}

/** Lee lo guardado en el dispositivo. Descarta lo que esté dañado y conserva el resto. */
export function leerGuardadas(texto: string | null): Guardada[] {
  try {
    const datos: unknown = JSON.parse(texto ?? '');
    return Array.isArray(datos) ? datos.filter(esGuardada) : [];
  } catch {
    return [];
  }
}
