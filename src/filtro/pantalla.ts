// Filtra la lista en el navegador. La página ya trae todas las plazas: aquí solo se colocan.
import { diaEnEuskadi } from '../datos/fechas.ts';
import { fechaCorta } from '../i18n/fechas.ts';
import { TEXTOS, type Idioma } from '../i18n/textos.ts';
import {
  encaje,
  hayFiltros,
  leerPerfil,
  plazoEn,
  type DatosFiltro,
  type Perfil,
} from './encaje.ts';

const CLAVE = 'deialdi-perfil';
const DIAS_URGENTE = 3;

const idioma: Idioma = document.documentElement.lang === 'eu' ? 'eu' : 'es';
const t = TEXTOS[idioma];

function pieza<T extends HTMLElement>(id: string, tipo: new () => T): T {
  const elemento = document.getElementById(id);
  if (!(elemento instanceof tipo)) throw new Error(`Falta #${id} en la página.`);
  return elemento;
}

const formulario = pieza('filtros', HTMLFormElement);
const panel = pieza('perfil', HTMLDetailsElement);
const perfilResumen = pieza('perfil-resumen', HTMLElement);
const resumen = pieza('resumen', HTMLElement);
const tituloSi = pieza('titulo-si', HTMLElement);
const notaSi = pieza('nota-si', HTMLElement);
const ninguna = pieza('ninguna', HTMLElement);
const listaSi = pieza('lista-si', HTMLElement);
const listaDuda = pieza('lista-duda', HTMLElement);
const seccionDuda = pieza('seccion-duda', HTMLElement);
const casillaEstatales = pieza('casilla-estatales', HTMLElement);
const quitar = formulario.querySelector('button');

const plazas = [...listaSi.querySelectorAll<HTMLElement>(':scope > li')].map((elemento) => ({
  elemento,
  datos: JSON.parse(elemento.dataset['filtro'] ?? '') as DatosFiltro,
}));

// El navegador puede impedir guardar (modo privado). Los filtros funcionan igual.
function guardado(): string | null {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

function guardar(perfil: Perfil): void {
  try {
    if (hayFiltros(perfil)) localStorage.setItem(CLAVE, JSON.stringify(perfil));
    else localStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento, el perfil dura lo que la página.
  }
}

function delFormulario(): Perfil {
  const datos = new FormData(formulario);
  return leerPerfil(
    JSON.stringify({
      estudios: datos.get('estudios'),
      euskera: datos.get('euskera'),
      zonas: datos.getAll('zonas'),
      estatales: datos.has('estatales'),
    }),
  );
}

function alFormulario(perfil: Perfil): void {
  for (const campo of formulario.elements) {
    if (campo instanceof HTMLSelectElement) {
      campo.value = campo.name === 'estudios' ? perfil.estudios : perfil.euskera;
    } else if (campo instanceof HTMLInputElement) {
      campo.checked =
        campo.name === 'estatales' ? perfil.estatales : perfil.zonas.some((z) => z === campo.value);
    }
  }
}

/** Pone los días que quedan según el día de hoy, no el de la descarga. */
function ponerPlazos(hoy: string): void {
  for (const { elemento, datos } of plazas) {
    const plazo = plazoEn(hoy, datos.inicio, datos.fin);
    const texto = elemento.querySelector('[data-queda]');
    if (!texto) continue;
    if (plazo.tipo === 'abierto') texto.textContent = t.quedan(plazo.dias);
    if (plazo.tipo === 'sin-abrir') {
      texto.textContent = t.abre(fechaCorta(datos.inicio ?? '', idioma));
    }
    elemento.classList.toggle('urgente', plazo.tipo === 'abierto' && plazo.dias <= DIAS_URGENTE);
  }
}

function resumirPerfil(perfil: Perfil): string {
  const partes = [
    perfil.estudios && t.nivelesEstudios[perfil.estudios],
    perfil.euskera === 'ninguno'
      ? t.sinAcreditar
      : perfil.euskera && `${t.euskera} ${perfil.euskera}`,
    ...perfil.zonas.map((z) => t.zonas[z]),
    perfil.zonas.length > 0 && perfil.estatales && t.conEstatales,
  ].filter(Boolean);
  return partes.join(', ') || t.sinFiltros;
}

function pintar(perfil: Perfil): void {
  const hoy = diaEnEuskadi(new Date());
  const cuenta = { si: 0, duda: 0, no: 0, 'estatal-oculta': 0 };
  ponerPlazos(hoy);
  for (const { elemento, datos } of plazas) {
    // Si la web lleva días sin actualizarse, lo que ya ha cerrado no se muestra.
    const cerrada = plazoEn(hoy, datos.inicio, datos.fin).tipo === 'cerrado';
    const resultado = encaje(datos, perfil);
    elemento.hidden = cerrada || resultado === 'no' || resultado === 'estatal-oculta';
    if (!cerrada) cuenta[resultado]++;
    // Se recorren en orden, así que cada lista conserva el orden por fecha.
    (resultado === 'duda' ? listaDuda : listaSi).append(elemento);
  }

  const filtrando = hayFiltros(perfil);
  resumen.textContent = filtrando
    ? t.resumen(cuenta.si, cuenta.duda, cuenta.no, cuenta['estatal-oculta'])
    : t.convocatorias(cuenta.si);
  tituloSi.textContent = filtrando ? t.encajan : t.todas;
  // Sin filtros, el recuento ya hace de título a la vista.
  tituloSi.classList.toggle('oculto', !filtrando);
  notaSi.hidden = !filtrando || !perfil.estudios || cuenta.si === 0;
  ninguna.hidden = !filtrando || cuenta.si > 0;
  seccionDuda.hidden = cuenta.duda === 0;
  perfilResumen.textContent = resumirPerfil(perfil);
  casillaEstatales.hidden = perfil.zonas.length === 0;
  if (quitar) quitar.hidden = !filtrando;
}

const inicial = leerPerfil(guardado());
alFormulario(inicial);
if (hayFiltros(inicial)) panel.open = matchMedia('(min-width: 56rem)').matches;
pintar(inicial);

formulario.addEventListener('change', () => {
  const perfil = delFormulario();
  guardar(perfil);
  pintar(perfil);
});
formulario.addEventListener('submit', (evento) => evento.preventDefault());
formulario.addEventListener('reset', () => {
  // El navegador vacía los campos justo después de este aviso.
  setTimeout(() => {
    const perfil = delFormulario();
    guardar(perfil);
    pintar(perfil);
    formulario.querySelector('select')?.focus();
  });
});
