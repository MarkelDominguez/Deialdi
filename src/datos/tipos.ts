export type Fuente = 'ivap' | 'gazteaukera' | 'euskadi';
export type NivelEuskera = 'B1' | 'B2' | 'C1' | 'C2';
export type NivelEstudios =
  'universitarios' | 'fp-superior' | 'bachiller-fp-media' | 'eso' | 'basicos';
/** «estatal»: la convoca un ministerio y el destino puede estar en cualquier sitio. */
export type Zona =
  'araba' | 'bizkaia' | 'gipuzkoa' | 'euskadi' | 'estatal' | 'sin-confirmar' | 'fuera';

export interface Euskera {
  estado: 'exigido' | 'segun-plaza' | 'no-exigido' | 'sin-confirmar';
  /** Niveles que cita la ficha. Vacío: no se sabe. */
  niveles: NivelEuskera[];
  texto: string;
}

export interface Titulacion {
  /** Cualquiera de estos niveles permite presentarse. Vacío: sin confirmar. */
  niveles: NivelEstudios[];
  texto: string;
}

export interface Plaza {
  id: string;
  /** null: la fuente no da un título legible. */
  titulo: string | null;
  organismo: string;
  zona: Zona;
  municipio: string;
  /** null: la fuente no dice cuántas. */
  numeroPlazas: number | null;
  tipo: string;
  grupo: string;
  /** Fechas AAAA-MM-DD. null: sin confirmar. */
  inicio: string | null;
  fin: string | null;
  /** Las fuentes dan plazos distintos; «fin» es el más temprano. */
  plazosDistintos: boolean;
  titulacion: Titulacion;
  euskera: Euskera;
  fuentes: { fuente: Fuente; url: string; fin: string | null }[];
  bases: string[];
}
