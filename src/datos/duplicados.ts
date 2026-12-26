import { diasEntre } from './fechas.ts';
import { normalizar } from './texto.ts';
import type { Plaza } from './tipos.ts';

const VACIAS = new Set(
  'de del la el los las en y e o u para por plaza plazas puesto puestos ayuntamiento'.split(' '),
);
const DIAS_MARGEN = 7;

function palabras(texto: string): Set<string> {
  return new Set(
    normalizar(texto)
      .split(/[^a-z0-9ñ]+/)
      .filter((p) => p.length > 1 && !VACIAS.has(p))
      // «técnico», «técnica» → «técnic»
      .map((p) => p.replace(/[oa]$/, '')),
  );
}

function puesto(plaza: Plaza): Set<string> {
  return palabras(
    normalizar(plaza.titulo ?? '')
      .replace(/^(?:[\d.]+|una?|dos|tres) (?:plazas?|puestos?|vacantes?) /, '')
      .replace(/\([^)]*(?:reservad|turno)[^)]*\)/g, ' ')
      .replace(/,? *en (?:el|la) +(?:ayuntamiento|diputacion|entidad)\b.*$/, '')
      .replace(/de la administracion general\b.*$/, ''),
  );
}

function organismo(plaza: Plaza): Set<string> {
  const o = normalizar(plaza.organismo);
  if (/gobierno vasco|administracion general de la comunidad autonoma de euskadi/.test(o)) {
    return new Set(['gobierno-vasco']);
  }
  return palabras(o);
}

const incluye = (a: Set<string>, b: Set<string>) => a.size > 0 && a.isSubsetOf(b);

function sonLaMisma(a: Plaza, b: Plaza): boolean {
  if (a.fin === null || b.fin === null || diasEntre(a.fin, b.fin) > DIAS_MARGEN) return false;
  const [pa, pb] = [puesto(a), puesto(b)];
  const [oa, ob] = [organismo(a), organismo(b)];
  return incluye(pa, pb) && incluye(pb, pa) && (incluye(oa, ob) || incluye(ob, oa));
}

function unir(principal: Plaza, otra: Plaza): Plaza {
  const fines = [principal.fin, otra.fin].filter((f) => f !== null).sort();
  return {
    ...principal,
    municipio: principal.municipio || otra.municipio,
    numeroPlazas: principal.numeroPlazas ?? otra.numeroPlazas,
    fin: fines[0] ?? null,
    plazosDistintos: new Set(fines).size > 1,
    fuentes: [...principal.fuentes, ...otra.fuentes],
    bases: [...new Set([...principal.bases, ...otra.bases])],
  };
}

/**
 * Une la ficha del IVAP con la de Gazteaukera cuando la pareja es inequívoca.
 * Si varias encajan no une ninguna: es mejor repetir una plaza que esconderla.
 */
export function unirRepetidas(plazas: Plaza[]): Plaza[] {
  const deGazteaukera = plazas.filter((p) => p.fuentes[0]?.fuente === 'gazteaukera');
  const resto = plazas.filter((p) => p.fuentes[0]?.fuente !== 'gazteaukera');
  const unidas = new Set<Plaza>();
  const resultado = resto.map((plaza) => {
    const parejas = deGazteaukera.filter((g) => sonLaMisma(plaza, g));
    const pareja = parejas[0];
    if (!pareja || parejas.length > 1) return plaza;
    if (resto.filter((r) => sonLaMisma(r, pareja)).length > 1) return plaza;
    unidas.add(pareja);
    return unir(plaza, pareja);
  });
  return [...resultado, ...deGazteaukera.filter((g) => !unidas.has(g))];
}
