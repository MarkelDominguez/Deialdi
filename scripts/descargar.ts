// Descarga las convocatorias y las deja en datos/convocatorias.json. Se ejecuta con «npm run datos».
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { enlaceOficial } from '../src/datos/enlaces.ts';
import { generar } from '../src/datos/generar.ts';

const INTENTOS = 3;
const MAXIMO_BYTES = 60_000_000;

async function leer(url: string): Promise<Uint8Array> {
  for (let intento = 1; ; intento++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'deialdi' },
        signal: AbortSignal.timeout(60_000),
      });
      if (!r.ok) throw new Error(`respuesta ${r.status}`);
      if (enlaceOficial(r.url) === null)
        throw new Error(`redirigido a un sitio no oficial: ${r.url}`);
      const bytes = await r.bytes();
      if (bytes.length > MAXIMO_BYTES) throw new Error('archivo demasiado grande');
      return bytes;
    } catch (error) {
      if (intento === INTENTOS) throw error;
      await new Promise((seguir) => setTimeout(seguir, intento * 2000));
    }
  }
}

const resultado = await generar(leer, new Date());
await mkdir('datos', { recursive: true });
// Se escribe aparte y se cambia de una vez: nunca queda un archivo a medias.
await writeFile('datos/convocatorias.nuevo.json', JSON.stringify(resultado, null, 1));
await rename('datos/convocatorias.nuevo.json', 'datos/convocatorias.json');
for (const aviso of resultado.avisos) console.warn(`AVISO: ${aviso}`);
console.log(`${resultado.plazas.length} convocatorias guardadas en datos/convocatorias.json`);
