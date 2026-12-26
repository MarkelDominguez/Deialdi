import { readFileSync } from 'node:fs';
import type { Resultado } from './generar.ts';

const ARCHIVO = process.env['DATOS'] ?? 'datos/convocatorias.json';

/** Lee las convocatorias al compilar. Sin datos no se genera la web. */
export function cargarConvocatorias(archivo = ARCHIVO): Resultado {
  let contenido: string;
  try {
    contenido = readFileSync(archivo, 'utf8');
  } catch (causa) {
    throw new Error(
      `No se puede leer ${archivo}. Descarga antes las convocatorias con «npm run datos».`,
      { cause: causa },
    );
  }
  const datos = JSON.parse(contenido) as Resultado;
  if (!Array.isArray(datos.plazas) || datos.plazas.length === 0) {
    throw new Error(`${archivo} no trae convocatorias.`);
  }
  return datos;
}
