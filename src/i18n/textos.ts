export const IDIOMAS = ['es', 'eu'] as const;
export type Idioma = (typeof IDIOMAS)[number];

interface Textos {
  nombreIdioma: string;
  titulo: string;
  descripcion: string;
  presentacion: string;
  estado: string;
  irAlContenido: string;
  cambiarIdioma: string;
}

// El euskera está pendiente de revisión por una persona que lo domine.
export const TEXTOS: Record<Idioma, Textos> = {
  es: {
    nombreIdioma: 'Castellano',
    titulo: 'Deialdi: empleo público en Euskadi',
    descripcion: 'Encuentra las plazas de empleo público que encajan contigo en Euskadi.',
    presentacion: 'Las plazas que encajan con tu titulación, tu euskera y tu zona.',
    estado: 'Estamos preparando la web. Todavía no hay convocatorias publicadas aquí.',
    irAlContenido: 'Ir al contenido',
    cambiarIdioma: 'Cambiar de idioma',
  },
  eu: {
    nombreIdioma: 'Euskara',
    titulo: 'Deialdi: enplegu publikoa Euskadin',
    descripcion: 'Aurkitu Euskadin zurekin bat datozen enplegu publikoko plazak.',
    presentacion: 'Zure titulazioarekin, euskara-mailarekin eta eremuarekin bat datozen plazak.',
    estado: 'Webgunea prestatzen ari gara. Oraindik ez dago deialdirik argitaratuta hemen.',
    irAlContenido: 'Joan edukira',
    cambiarIdioma: 'Aldatu hizkuntza',
  },
};
