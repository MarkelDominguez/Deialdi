import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';

export const DATOS_DE_PRUEBA = 'tests/datos/convocatorias.json';

/** Compila la web en una carpeta temporal y devuelve su ruta. */
export function compilar(datos: string): string {
  // En el mismo disco que el proyecto: Astro mueve archivos y no puede hacerlo entre discos.
  mkdirSync('.astro', { recursive: true });
  const salida = mkdtempSync('.astro/prueba-');
  execFileSync('npx', ['astro', 'build', '--outDir', salida], {
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', NODE_ENV: 'production', DATOS: datos },
    stdio: 'pipe',
  });
  return salida;
}
