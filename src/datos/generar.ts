import { z } from 'zod';
import { aPlaza, carpetaDe, esquemaRegistro, fuenteDe, type Registro } from './catalogo.ts';
import { unirRepetidas } from './duplicados.ts';
import { aFechaIso, diaEnEuskadi, diasEntre } from './fechas.ts';
import { completar } from './ficha.ts';
import { completarConPagina } from './pagina.ts';
import type { Plaza } from './tipos.ts';

export const URL_CATALOGO =
  'https://opendata.euskadi.eus/contenidos/ds_rrhh/empleo_publico_otras_ope/opendata/ofertas.json';

const MINIMO_REGISTROS = 5000; // El catálogo tenía 9.353 el 2026-12-26.
const MAXIMO_FALLIDOS = 0.02;
const MAXIMO_FICHAS_FALLIDAS = 0.25;
const DIAS_SIN_PLAZO = 365;
const FICHAS_A_LA_VEZ = 4;

export type Leer = (url: string) => Promise<Uint8Array>;

export interface Resultado {
  generado: string;
  plazas: Plaza[];
  avisos: string[];
}

/** Lanza un error si los datos no son de fiar: así la web conserva la versión anterior. */
export async function generar(
  leer: Leer,
  ahora: Date,
  minimo = MINIMO_REGISTROS,
): Promise<Resultado> {
  const hoy = diaEnEuskadi(ahora);
  const avisos: string[] = [];
  const registros = validar(await leer(URL_CATALOGO), minimo, avisos);

  const abierta = ({ zona, fin }: Plaza) => zona !== 'fuera' && (fin === null || fin >= hoy);
  const candidatas = registros
    .map((registro) => ({ registro, plaza: aPlaza(registro, hoy) }))
    .filter(({ plaza }) => abierta(plaza));

  let pedidas = 0;
  let fallidas = 0;
  let noSonEmpleo = 0;
  const intentar = async <T>(
    url: string,
    usar: (bytes: Uint8Array) => T,
    siFalla: T,
  ): Promise<T> => {
    pedidas++;
    try {
      return usar(await leer(url));
    } catch (error) {
      fallidas++;
      avisos.push(
        `Ficha no leída: ${url} (${error instanceof Error ? error.message : String(error)})`,
      );
      return siFalla;
    }
  };

  const plazas = await porTandas(candidatas, FICHAS_A_LA_VEZ, async ({ registro, plaza }) => {
    if (plaza.fin === null) {
      const publicada =
        plaza.inicio ??
        fechaDeCarpeta(registro) ??
        (await intentar(registro.metadataXML, ultimaFecha, null));
      if (publicada && publicada < hoy && diasEntre(publicada, hoy) > DIAS_SIN_PLAZO) return null;
    }
    if (fuenteDe(registro) !== 'gazteaukera')
      return intentar(registro.dataXML, (bytes) => completar(plaza, bytes, hoy), plaza);
    return intentar<Plaza | null>(
      registro.physicalUrl,
      (bytes) => {
        const completa = completarConPagina(plaza, bytes);
        if (completa === null) noSonEmpleo++;
        return completa;
      },
      plaza,
    );
  });

  if (pedidas > 0 && fallidas / pedidas > MAXIMO_FICHAS_FALLIDAS) {
    throw new Error(`No se han podido leer ${fallidas} de ${pedidas} fichas.`);
  }

  if (noSonEmpleo > 0)
    avisos.push(`Páginas de Gazteaukera quitadas por no ser un empleo: ${noSonEmpleo}`);

  // La ficha puede aclarar que una plaza es de fuera o que ya ha cerrado.
  const visibles = unirRepetidas(plazas.filter((p) => p !== null && abierta(p)) as Plaza[]);
  if (visibles.length === 0) throw new Error('No ha quedado ninguna convocatoria abierta.');
  if (new Set(visibles.map((p) => p.id)).size !== visibles.length)
    throw new Error('Hay identificadores repetidos.');

  // Primero lo que antes vence; al final, lo que no tiene plazo confirmado.
  visibles.sort(
    (a, b) => (a.fin ?? '9999').localeCompare(b.fin ?? '9999') || a.id.localeCompare(b.id),
  );
  return { generado: ahora.toISOString(), plazas: visibles, avisos };
}

function validar(bytes: Uint8Array, minimo: number, avisos: string[]): Registro[] {
  const lista = z
    .array(z.unknown())
    .parse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
  if (lista.length < minimo)
    throw new Error(`El catálogo trae ${lista.length} registros; se esperaban al menos ${minimo}.`);
  const validos: Registro[] = [];
  for (const [i, dato] of lista.entries()) {
    const r = esquemaRegistro.safeParse(dato);
    if (r.success) validos.push(r.data);
    else
      avisos.push(
        `Registro ${i} descartado: ${r.error.issues.map((e) => `${e.path.join('.')} ${e.message}`).join('; ')}`,
      );
  }
  const malos = lista.length - validos.length;
  if (malos / lista.length > MAXIMO_FALLIDOS) {
    throw new Error(`${malos} de ${lista.length} registros no tienen el formato esperado.`);
  }
  return validos;
}

/** Gazteaukera nombra sus carpetas con el momento de creación en milisegundos. */
function fechaDeCarpeta(registro: Registro): string | null {
  const ms = /^empleo_publico_(\d{13})$/.exec(carpetaDe(registro))?.[1];
  return ms ? diaEnEuskadi(new Date(Number(ms))) : null;
}

function ultimaFecha(bytes: Uint8Array): string | null {
  const xml = new TextDecoder('windows-1252').decode(bytes);
  const fechas = [...xml.matchAll(/<(?:createDate|publishDate)>(\d{2}\/\d{2}\/\d{4})/g)].map((m) =>
    aFechaIso(m[1] ?? ''),
  );
  return (
    fechas
      .filter((f) => f !== null)
      .sort()
      .at(-1) ?? null
  );
}

async function porTandas<T, R>(
  lista: T[],
  tamano: number,
  hacer: (dato: T) => Promise<R>,
): Promise<R[]> {
  const resultados: R[] = [];
  for (let i = 0; i < lista.length; i += tamano) {
    resultados.push(...(await Promise.all(lista.slice(i, i + tamano).map(hacer))));
  }
  return resultados;
}
