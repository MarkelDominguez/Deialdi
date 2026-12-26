import type { Euskera, NivelEstudios, NivelEuskera, Titulacion } from './tipos.ts';
import { normalizar } from './texto.ts';

// Equivalencia oficial entre perfiles lingüísticos y niveles europeos (Decreto 297/2010).
const PERFILES: Record<string, NivelEuskera> = { 1: 'B1', 2: 'B2', 3: 'C1', 4: 'C2' };

function nivelesDe(texto: string): NivelEuskera[] {
  const niveles = new Set<NivelEuskera>();
  const perfiles =
    /(?:\bpl|\bperfil(?:es)?(?: linguisticos?)?(?: de euskera)?) ?([1-4](?:(?:, ?| y | o )[1-4])*)(?!\d)/g;
  for (const [, lista = ''] of texto.matchAll(perfiles)) {
    for (const n of lista.match(/[1-4]/g) ?? []) niveles.add(PERFILES[n] as NivelEuskera);
  }
  for (const [nivel] of texto.matchAll(/(?<![a-z])[bc][12](?!\d)/g)) {
    niveles.add(nivel.toUpperCase() as NivelEuskera);
  }
  return [...niveles].sort();
}

/** Interpreta el perfil de euskera. Solo afirma lo que la ficha dice; lo demás es «sin confirmar». */
export function leerEuskera(perfil: string, distribucion: string, hoy: string): Euskera {
  const p = normalizar(perfil);
  const d = normalizar(distribucion);

  // El reparto de plazas, si lo hay, es más preciso que el texto general.
  if (/exigencia de perfil/.test(d)) {
    const exigidos = d.replace(/sin exigencia de perfil(?: linguistico)?/g, '');
    return {
      estado: /sin exigencia de perfil/.test(d) ? 'segun-plaza' : 'exigido',
      niveles: nivelesDe(exigidos),
      texto: perfil,
    };
  }

  return { estado: estadoEuskera(p, hoy), niveles: nivelesDe(p), texto: perfil };
}

function estadoEuskera(p: string, hoy: string): Euskera['estado'] {
  if (/^no (?:hay|se exige|se requiere|es necesario)\b/.test(p)) return 'no-exigido';
  if (/pueden? ser requisitos?/.test(p)) return 'segun-plaza';

  const noPreceptivo = /no (?:es |tiene caracter )?preceptiv|sin (?:fecha de )?preceptividad/;
  const resto = p.replace(new RegExp(noPreceptivo, 'g'), '');
  const vencimiento = /preceptividad:? (\d{2})\/(\d{2})\/(\d{4})/.exec(resto);
  const exigido = vencimiento
    ? `${vencimiento[3]}-${vencimiento[2]}-${vencimiento[1]}` <= hoy
    : /preceptivo|requisito|se exige|acredita/.test(resto);

  if (noPreceptivo.test(p)) return /preceptiv/.test(resto) ? 'segun-plaza' : 'no-exigido';
  return exigido ? 'exigido' : 'sin-confirmar';
}

const ESTUDIOS: [NivelEstudios, RegExp][] = [
  [
    'universitarios',
    /(?<!\bi{1,2} )\bgrado\b(?! (?:medio|superior))|facultativ[oa](?:\/a)? especialista|licenciatura|licenciad|diplomatura|diplomad|ingenier|arquitect|universitari|titulo superior|titulacion media|medicina|veterinaria/,
  ],
  [
    'fp-superior',
    /tecnic[oa](?:\/a)? superior(?! de prevencion)|grado superior|(?:3\.?.?|tercer|segundo) (?:de |grado de )formacion profesional|f\.?p\.? ?(?:2|ii)\b|formacion profesional de ii grado/,
  ],
  ['bachiller-fp-media', /bachiller|grado medio|\bbup\b/],
  ['eso', /graduad[oa] (?:en|escolar)|secundaria obligatori[ao]|\be\.?s\.?o\b|graduado escolar/],
  [
    'basicos',
    /certificado de escolaridad|estudios primarios|sin titulacion|no se exige titulacion/,
  ],
];

const POR_GRUPO: Record<string, NivelEstudios> = {
  A1: 'universitarios',
  A2: 'universitarios',
  B: 'fp-superior',
  C1: 'bachiller-fp-media',
  C2: 'eso',
  AP: 'basicos',
};

/** Reúne todos los niveles que cita la ficha: ante la duda, admite de más y no oculta la plaza. */
export function leerTitulacion(texto: string, grupo: string): Titulacion {
  const t = normalizar(texto);
  const citados = ESTUDIOS.filter(([, patron]) => patron.test(t)).map(([nivel]) => nivel);
  const delGrupo = POR_GRUPO[grupo.trim().toUpperCase()];
  return { niveles: citados.length > 0 ? citados : delGrupo ? [delGrupo] : [], texto };
}
