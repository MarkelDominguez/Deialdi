// Filtra la lista en el navegador. La página ya trae todas las plazas: aquí solo se colocan.
import { diaEnEuskadi } from '../datos/fechas.ts';
import { fechaCorta } from '../i18n/fechas.ts';
import { NOMBRE_FUENTE, TEXTOS, type Idioma } from '../i18n/textos.ts';
import {
  encaje,
  hayFiltros,
  leerPerfil,
  plazoEn,
  type DatosFiltro,
  type Perfil,
} from './encaje.ts';
import { actualizar, alternar, estaGuardada, leerGuardadas, type Guardada } from './guardadas.ts';

const CLAVE = 'deialdi-perfil';
const CLAVE_GUARDADAS = 'deialdi-guardadas';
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
const verGuardadas = pieza('ver-guardadas', HTMLButtonElement);
const avisoGuardar = pieza('aviso-guardar', HTMLElement);
const plantilla = pieza('plantilla-guardada', HTMLTemplateElement);
const quitar = formulario.querySelector('button');

const plazas = [...listaSi.querySelectorAll<HTMLElement>(':scope > li')].map((elemento) => ({
  elemento,
  datos: JSON.parse(elemento.dataset['filtro'] ?? '') as DatosFiltro,
  guardable: JSON.parse(elemento.dataset['guardable'] ?? '') as Guardada,
}));

// El navegador puede impedir guardar (modo privado). Los filtros funcionan igual.
function guardado(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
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
    if (plazo.tipo === 'cerrado') texto.textContent = t.plazoCerrado;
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

const enLosDatos = plazas.map((p) => p.guardable);

function cargarGuardadas(): Guardada[] {
  return actualizar(leerGuardadas(guardado(CLAVE_GUARDADAS)), enLosDatos);
}

let guardadas = cargarGuardadas();
let viendoGuardadas = false;
/** Si el navegador no deja guardar, las favoritas duran lo que la página. */
let soloEnMemoria = false;
/** Guardadas que ya no están en los datos. Se crean al verlas y se quitan al volver. */
let ausentes: { elemento: HTMLElement; guardable: Guardada }[] = [];

function guardarGuardadas(): void {
  try {
    if (guardadas.length > 0) {
      localStorage.setItem(CLAVE_GUARDADAS, JSON.stringify(guardadas));
    } else localStorage.removeItem(CLAVE_GUARDADAS);
  } catch {
    soloEnMemoria = true;
    avisoGuardar.textContent = t.noSeGuarda;
  }
}

/** Crea una plaza con lo guardado en el dispositivo. Todo se pone como texto. */
function crearAusente(guardable: Guardada, numero: number, hoy: string) {
  const copia = plantilla.content.cloneNode(true) as DocumentFragment;
  const parte = (selector: string): HTMLElement => {
    const elemento = copia.querySelector<HTMLElement>(selector);
    if (!elemento) throw new Error(`Falta ${selector} en la plantilla.`);
    return elemento;
  };
  const cerrada = guardable.fin !== null && guardable.fin < hoy;
  parte('.fecha').textContent = guardable.fin ? fechaCorta(guardable.fin, idioma) : t.sinFecha;
  parte('.queda').textContent = cerrada ? t.plazoCerrado : t.yaNoAparece;
  const titulo = parte('h3');
  titulo.id = `titulo-ausente-${numero}`;
  titulo.textContent = guardable.titulo ?? t.sinTitulo;
  if (guardable.titulo) titulo.lang = 'es';
  parte('.organismo').textContent = guardable.organismo;
  parte('.guardar').setAttribute('aria-describedby', titulo.id);
  for (const { fuente, url } of guardable.fuentes) {
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.textContent = t.fichaOficial(NOMBRE_FUENTE[fuente]);
    parte('.enlaces').append(enlace);
  }
  return { elemento: parte('.plaza'), guardable };
}

function pintarBotones(): void {
  for (const { elemento, guardable } of [...plazas, ...ausentes]) {
    const boton = elemento.querySelector<HTMLButtonElement>('.guardar');
    if (!boton) continue;
    const esta = estaGuardada(guardadas, guardable);
    boton.hidden = false;
    boton.textContent = esta ? t.guardada : t.guardar;
    boton.setAttribute('aria-pressed', String(esta));
  }
  verGuardadas.hidden = guardadas.length === 0 && !viendoGuardadas;
  verGuardadas.textContent = viendoGuardadas ? t.volverALista : t.verGuardadas(guardadas.length);
}

function quitarAusentes(): void {
  for (const { elemento } of ausentes) elemento.remove();
  ausentes = [];
}

/** Muestra solo las guardadas, encajen o no: primero las abiertas y al final las cerradas. */
function pintarGuardadas(): void {
  const hoy = diaEnEuskadi(new Date());
  ponerPlazos(hoy);
  quitarAusentes();
  ausentes = guardadas
    .filter((g) => !estaGuardada(enLosDatos, g))
    .map((g, i) => crearAusente(g, i, hoy));

  for (const { elemento, guardable } of plazas) {
    elemento.hidden = !estaGuardada(guardadas, guardable);
  }
  const orden = ({ fin }: Guardada) => `${fin !== null && fin < hoy ? 1 : 0}${fin ?? '9999'}`;
  const todas = [...plazas, ...ausentes].sort((a, b) =>
    orden(a.guardable).localeCompare(orden(b.guardable)),
  );
  listaSi.append(...todas.map((p) => p.elemento));

  resumen.textContent = t.guardadas(guardadas.length);
  tituloSi.textContent = t.tituloGuardadas;
  // El recuento ya hace de título a la vista.
  tituloSi.classList.add('oculto');
  notaSi.hidden = true;
  ninguna.hidden = true;
  seccionDuda.hidden = true;
  pintarBotones();
}

function pintar(perfil: Perfil): void {
  viendoGuardadas = false;
  quitarAusentes();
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
  pintarBotones();
}

const inicial = leerPerfil(guardado(CLAVE));
alFormulario(inicial);
if (hayFiltros(inicial)) panel.open = matchMedia('(min-width: 56rem)').matches;
pintar(inicial);
// Así conservan el último plazo conocido si más adelante salen de los datos.
if (guardadas.length > 0) guardarGuardadas();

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

verGuardadas.addEventListener('click', () => {
  viendoGuardadas = !viendoGuardadas;
  if (viendoGuardadas) pintarGuardadas();
  else pintar(delFormulario());
});

pieza('resultados', HTMLElement).addEventListener('click', (evento) => {
  const boton = evento.target instanceof Element ? evento.target.closest('.guardar') : null;
  const plaza = [...plazas, ...ausentes].find((p) => boton && p.elemento.contains(boton));
  if (!plaza) return;
  // Otra pestaña puede haber cambiado la lista.
  if (!soloEnMemoria) guardadas = cargarGuardadas();
  guardadas = alternar(guardadas, plaza.guardable);
  guardarGuardadas();
  if (!viendoGuardadas) return pintarBotones();
  pintarGuardadas();
  // La plaza quitada ya no está: el foco pasa a un sitio que sí existe.
  if (!estaGuardada(guardadas, plaza.guardable)) verGuardadas.focus();
});
