import type { Fuente, NivelEstudios, Zona } from '../datos/tipos.ts';

export const IDIOMAS = ['es', 'eu'] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const NOMBRE_FUENTE: Record<Fuente, string> = {
  ivap: 'IVAP',
  gazteaukera: 'Gazteaukera',
  euskadi: 'Euskadi.eus',
};

interface Textos {
  nombreIdioma: string;
  titulo: string;
  descripcion: string;
  presentacion: string;
  irAlContenido: string;
  cambiarIdioma: string;

  perfil: string;
  sinFiltros: string;
  misEstudios: string;
  miEuskera: string;
  dondeBusco: string;
  incluirEstatales: string;
  conEstatales: string;
  sinFiltrar: string;
  sinAcreditar: string;
  quitarFiltros: string;
  soloAqui: string;
  sinJavascript: string;

  todas: string;
  encajan: string;
  encajanNota: string;
  podrian: string;
  podrianNota: string;
  ningunaEncaja: string;
  convocatorias: (n: number) => string;
  resumen: (si: number, duda: number, no: number, estatales: number) => string;

  guardar: string;
  guardada: string;
  verGuardadas: (n: number) => string;
  volverALista: string;
  tituloGuardadas: string;
  guardadas: (n: number) => string;
  noSeGuarda: string;

  finDePlazo: string;
  plazoCerrado: string;
  yaNoAparece: string;
  sinFecha: string;
  plazoSinConfirmar: string;
  quedan: (dias: number) => string;
  abre: (fecha: string) => string;
  plazosDistintos: (fechas: string) => string;

  sinTitulo: string;
  plazas: (n: number) => string;
  estudios: string;
  euskera: string;
  sinConfirmar: string;
  requisitosSinConfirmar: string;
  grupo: (g: string) => string;
  euskeraExigido: (niveles: string) => string;
  euskeraSegunPlaza: (niveles: string) => string;
  euskeraNoExigido: string;
  euskeraDudoso: (niveles: string) => string;
  leerRequisitos: string;
  fichaOficial: (fuente: string) => string;
  bases: (numero: number, total: number) => string;

  actualizado: (fecha: string) => string;
  noOficial: string;
  fuenteDatos: string;
  licencia: string;
  nivelesEstudios: Record<NivelEstudios, string>;
  zonas: Record<Zona, string>;
}

// El euskera lo revisó Markel el 2026-12-28. Un texto nuevo o cambiado necesita otra revisión.
export const TEXTOS: Record<Idioma, Textos> = {
  es: {
    nombreIdioma: 'Castellano',
    titulo: 'Deialdi: empleo público en Euskadi',
    descripcion: 'Encuentra las plazas de empleo público que encajan contigo en Euskadi.',
    presentacion: 'Empleo público en Euskadi, por fecha de cierre',
    irAlContenido: 'Ir al contenido',
    cambiarIdioma: 'Cambiar de idioma',

    perfil: 'Mi perfil',
    sinFiltros: 'sin filtros',
    misEstudios: 'Mis estudios',
    miEuskera: 'Mi euskera',
    dondeBusco: 'Dónde busco',
    incluirEstatales: 'Incluir plazas estatales',
    conEstatales: 'estatales',
    sinFiltrar: 'Sin filtrar',
    sinAcreditar: 'Sin título de euskera',
    quitarFiltros: 'Quitar filtros',
    soloAqui: 'Se guarda solo en este dispositivo.',
    sinJavascript: 'Para filtrar hay que activar JavaScript. La lista completa está debajo.',

    todas: 'Todas las convocatorias',
    encajan: 'Encajan con tu perfil',
    encajanNota: 'Comprueba en la ficha si piden una titulación concreta.',
    podrian: 'Podrían encajar',
    podrianNota: 'Les falta algún dato, o depende de la plaza que elijas.',
    ningunaEncaja: 'Ninguna encaja con seguridad. Prueba a quitar algún filtro.',
    convocatorias: (n) => (n === 1 ? '1 convocatoria' : `${n} convocatorias`),
    resumen: (si, duda, no, estatales) =>
      `Encajan: ${si}. Podrían encajar: ${duda}. ${estatales > 0 ? `Estatales ocultas: ${estatales}. ` : ''}No encajan y no se muestran: ${no}.`,

    guardar: 'Guardar',
    guardada: 'Guardada',
    verGuardadas: (n) => `Ver guardadas (${n})`,
    volverALista: 'Volver a la lista',
    tituloGuardadas: 'Plazas guardadas',
    guardadas: (n) => (n === 0 ? 'No tienes plazas guardadas.' : `Guardadas: ${n}`),
    noSeGuarda:
      'Tu navegador no deja guardar datos. Perderás las plazas guardadas al cerrar o recargar la página.',

    finDePlazo: 'Fin de plazo',
    plazoCerrado: 'Plazo cerrado',
    yaNoAparece: 'Ya no aparece en la fuente',
    sinFecha: 'Sin fecha',
    plazoSinConfirmar: 'Plazo sin confirmar',
    quedan: (d) =>
      d === 0 ? 'Último día' : d === 1 ? 'Queda 1\u00a0día' : `Quedan ${d}\u00a0días`,
    abre: (f) => `Se abre el ${f}`,
    plazosDistintos: (f) => `Las fuentes dan plazos distintos (${f}). Mostramos el más temprano.`,

    sinTitulo: 'Título sin confirmar',
    plazas: (n) => (n === 1 ? '1 plaza' : `${n.toLocaleString('es')} plazas`),
    estudios: 'Estudios',
    euskera: 'Euskera',
    sinConfirmar: 'Sin confirmar',
    requisitosSinConfirmar: 'Estudios y euskera sin confirmar',
    grupo: (g) => `grupo ${g}`,
    euskeraExigido: (n) => `${n}, obligatorio`,
    euskeraSegunPlaza: (n) => `${n}, obligatorio según la plaza`,
    euskeraNoExigido: 'No es obligatorio',
    euskeraDudoso: (n) => `${n}, sin confirmar si es obligatorio`,
    leerRequisitos: 'Leer los requisitos',
    fichaOficial: (f) => `Ficha en ${f}`,
    bases: (n, total) => (total === 1 ? 'Bases' : `Bases (${n} de ${total})`),

    actualizado: (f) => `Datos actualizados el ${f}.`,
    noOficial:
      'Esta web no es oficial. Antes de apuntarte, comprueba el plazo y los requisitos en las bases.',
    fuenteDatos: 'Datos de Open Data Euskadi, reordenados por Deialdi',
    licencia: 'Licencia CC BY 4.0',
    nivelesEstudios: {
      basicos: 'Estudios básicos',
      eso: 'ESO o graduado escolar',
      'bachiller-fp-media': 'Bachiller o FP de grado medio',
      'fp-superior': 'FP de grado superior',
      universitarios: 'Universitarios',
    },
    zonas: {
      araba: 'Araba',
      bizkaia: 'Bizkaia',
      gipuzkoa: 'Gipuzkoa',
      euskadi: 'Euskadi, destino sin concretar',
      estatal: 'Estatal, destino sin concretar',
      'sin-confirmar': 'Zona sin confirmar',
      fuera: 'Fuera de Euskadi',
    },
  },
  eu: {
    nombreIdioma: 'Euskara',
    titulo: 'Deialdi: enplegu publikoa Euskadin',
    descripcion: 'Aurkitu zurekin bat datozen enplegu publikoko plazak Euskadin.',
    presentacion: 'Enplegu publikoa Euskadin, itxiera-dataren arabera',
    irAlContenido: 'Joan edukira',
    cambiarIdioma: 'Aldatu hizkuntza',

    perfil: 'Nire profila',
    sinFiltros: 'iragazkirik gabe',
    misEstudios: 'Nire ikasketak',
    miEuskera: 'Nire euskara',
    dondeBusco: 'Non bilatzen dudan',
    incluirEstatales: 'Sartu Estatuko plazak',
    conEstatales: 'Estatukoak',
    sinFiltrar: 'Iragazi gabe',
    sinAcreditar: 'Euskara-titulurik gabe',
    quitarFiltros: 'Kendu iragazkiak',
    soloAqui: 'Gailu honetan bakarrik gordetzen da.',
    sinJavascript: 'Iragazteko, JavaScript aktibatu behar da. Zerrenda osoa behean dago.',

    todas: 'Deialdi guztiak',
    encajan: 'Zure profilarekin bat datoz',
    encajanNota: 'Begiratu fitxan titulazio zehatz bat eskatzen duten.',
    podrian: 'Baliteke bat etortzea',
    podrianNota: 'Daturen bat falta zaie, edo aukeratzen duzun plazaren araberakoa da.',
    ningunaEncaja: 'Ez dago ziurtasunez bat datorren deialdirik. Saiatu iragazkiren bat kentzen.',
    convocatorias: (n) => (n === 1 ? 'Deialdi bat' : `${n} deialdi`),
    resumen: (si, duda, no, estatales) =>
      `Bat datoz: ${si}. Baliteke bat etortzea: ${duda}. ${estatales > 0 ? `Estatukoak, ezkutuan: ${estatales}. ` : ''}Ez datoz bat, eta ez dira erakusten: ${no}.`,

    guardar: 'Gorde',
    guardada: 'Gordeta',
    verGuardadas: (n) => `Ikusi gordetakoak (${n})`,
    volverALista: 'Itzuli zerrendara',
    tituloGuardadas: 'Gordetako plazak',
    guardadas: (n) => (n === 0 ? 'Ez duzu plazarik gordeta.' : `Gordetakoak: ${n}`),
    noSeGuarda:
      'Zure nabigatzaileak ez du uzten datuak gordetzen. Orria ixtean edo berriz kargatzean, gordetako plazak galduko dituzu.',

    finDePlazo: 'Epearen amaiera',
    plazoCerrado: 'Epea itxita',
    yaNoAparece: 'Jada ez da iturrian agertzen',
    sinFecha: 'Datarik ez',
    plazoSinConfirmar: 'Epea baieztatu gabe',
    quedan: (d) =>
      d === 0
        ? 'Azken eguna'
        : d === 1
          ? 'Egun\u00a0bat geratzen da'
          : `${d}\u00a0egun geratzen dira`,
    abre: (f) => `Irekiera: ${f}`,
    plazosDistintos: (f) =>
      `Iturriek epe desberdinak ematen dituzte (${f}). Lehen amaitzen dena erakusten dugu.`,

    sinTitulo: 'Izenburua baieztatu gabe',
    plazas: (n) => (n === 1 ? 'Plaza bat' : `${n.toLocaleString('es')} plaza`),
    estudios: 'Ikasketak',
    euskera: 'Euskara',
    sinConfirmar: 'Baieztatu gabe',
    requisitosSinConfirmar: 'Ikasketak eta euskara baieztatu gabe',
    grupo: (g) => `${g} taldea`,
    euskeraExigido: (n) => `${n}, nahitaezkoa`,
    euskeraSegunPlaza: (n) => `${n}, nahitaezkoa plaza batzuetan`,
    euskeraNoExigido: 'Ez da nahitaezkoa',
    euskeraDudoso: (n) => `${n}, nahitaezkoa den baieztatu gabe`,
    leerRequisitos: 'Irakurri baldintzak',
    fichaOficial: (f) => `Fitxa: ${f}`,
    bases: (n, total) => (total === 1 ? 'Oinarriak' : `Oinarriak (${n}/${total})`),

    actualizado: (f) => `Datuak eguneratuta: ${f}.`,
    noOficial:
      'Webgune hau ez da ofiziala. Izena eman aurretik, egiaztatu epea eta baldintzak oinarrietan.',
    fuenteDatos: 'Open Data Euskadiren datuak, Deialdik berrantolatuta',
    licencia: 'CC BY 4.0 baimena',
    nivelesEstudios: {
      basicos: 'Oinarrizko ikasketak',
      eso: 'DBH edo eskola-graduatua',
      'bachiller-fp-media': 'Batxilergoa edo erdi-mailako LH',
      'fp-superior': 'Goi-mailako LH',
      universitarios: 'Unibertsitate-ikasketak',
    },
    zonas: {
      araba: 'Araba',
      bizkaia: 'Bizkaia',
      gipuzkoa: 'Gipuzkoa',
      euskadi: 'Euskadi, lantokia zehaztu gabe',
      estatal: 'Estatukoa, lantokia zehaztu gabe',
      'sin-confirmar': 'Eremua baieztatu gabe',
      fuera: 'Euskaditik kanpo',
    },
  },
};
