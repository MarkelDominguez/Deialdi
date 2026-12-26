import type { NivelEstudios, NivelEuskera, Plaza, Zona } from '../datos/tipos.ts';

export const ESTUDIOS = [
  'basicos',
  'eso',
  'bachiller-fp-media',
  'fp-superior',
  'universitarios',
] as const satisfies NivelEstudios[];
export const EUSKERA = ['ninguno', 'B1', 'B2', 'C1', 'C2'] as const satisfies (
  'ninguno' | NivelEuskera
)[];
export const ZONAS = ['araba', 'bizkaia', 'gipuzkoa'] as const satisfies Zona[];

/** Lo que la persona dice de sí misma. Vacío significa que no quiere filtrar por eso. */
export interface Perfil {
  estudios: (typeof ESTUDIOS)[number] | '';
  euskera: (typeof EUSKERA)[number] | '';
  zonas: (typeof ZONAS)[number][];
  /** Al buscar por zona, mostrar también las estatales, que no dicen el destino. */
  estatales: boolean;
}

export const PERFIL_VACIO: Perfil = { estudios: '', euskera: '', zonas: [], estatales: false };

/**
 * «duda»: a la ficha le falta el dato. Nunca se oculta por eso.
 * «estatal-oculta»: se vería al marcar la casilla de las estatales.
 */
export type Encaje = 'si' | 'duda' | 'no' | 'estatal-oculta';

/** La parte de la plaza que hace falta para filtrar en el navegador. */
export interface DatosFiltro {
  estudios: NivelEstudios[];
  euskera: { estado: Plaza['euskera']['estado']; niveles: NivelEuskera[] };
  zona: Zona;
  inicio: string | null;
  fin: string | null;
}

function encajanEstudios(admitidos: NivelEstudios[], mios: NivelEstudios): Encaje {
  if (admitidos.length === 0) return 'duda';
  // Un título superior también permite presentarse a plazas que piden menos.
  return admitidos.some((n) => ESTUDIOS.indexOf(n) <= ESTUDIOS.indexOf(mios)) ? 'si' : 'no';
}

function encajaEuskera(
  { estado, niveles }: DatosFiltro['euskera'],
  mio: (typeof EUSKERA)[number],
): Encaje {
  if (estado === 'no-exigido') return 'si';
  if (niveles.length === 0) return 'duda';
  if (niveles.some((n) => EUSKERA.indexOf(n) <= EUSKERA.indexOf(mio))) return 'si';
  return estado === 'exigido' ? 'no' : 'duda';
}

function encajaZona(zona: Zona, mias: Perfil['zonas']): Encaje {
  const concreta = ZONAS.find((z) => z === zona);
  if (!concreta) return 'duda';
  return mias.includes(concreta) ? 'si' : 'no';
}

export function encaje(plaza: DatosFiltro, perfil: Perfil): Encaje {
  const partes: Encaje[] = [];
  if (perfil.estudios) partes.push(encajanEstudios(plaza.estudios, perfil.estudios));
  if (perfil.euskera) partes.push(encajaEuskera(plaza.euskera, perfil.euskera));
  if (perfil.zonas.length > 0) partes.push(encajaZona(plaza.zona, perfil.zonas));
  if (partes.includes('no')) return 'no';
  if (plaza.zona === 'estatal' && perfil.zonas.length > 0 && !perfil.estatales) {
    return 'estatal-oculta';
  }
  return partes.includes('duda') ? 'duda' : 'si';
}

export function hayFiltros(perfil: Perfil): boolean {
  return perfil.estudios !== '' || perfil.euskera !== '' || perfil.zonas.length > 0;
}

/** Lee el perfil guardado. Si está dañado o es de otra versión, ignora lo que no valga. */
export function leerPerfil(guardado: string | null): Perfil {
  let datos: unknown;
  try {
    datos = JSON.parse(guardado ?? '');
  } catch {
    return PERFIL_VACIO;
  }
  const { estudios, euskera, zonas, estatales } = (datos ?? {}) as Record<string, unknown>;
  return {
    estudios: ESTUDIOS.find((e) => e === estudios) ?? '',
    euskera: EUSKERA.find((e) => e === euskera) ?? '',
    zonas: Array.isArray(zonas) ? ZONAS.filter((z) => zonas.includes(z)) : [],
    estatales: estatales === true,
  };
}

export type Plazo =
  { tipo: 'cerrado' | 'sin-abrir' | 'sin-confirmar' } | { tipo: 'abierto'; dias: number };

/** Situación del plazo en un día concreto (AAAA-MM-DD). El último día todavía cuenta. */
export function plazoEn(hoy: string, inicio: string | null, fin: string | null): Plazo {
  if (fin !== null && fin < hoy) return { tipo: 'cerrado' };
  if (inicio !== null && inicio > hoy) return { tipo: 'sin-abrir' };
  if (fin === null) return { tipo: 'sin-confirmar' };
  return { tipo: 'abierto', dias: Math.round((Date.parse(fin) - Date.parse(hoy)) / 86_400_000) };
}
