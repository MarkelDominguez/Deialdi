// Ejecuta las órdenes de comprobaciones.json en GitHub, donde no está el comprobador del equipo.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { z } from 'zod';

const { comprobaciones } = z
  .object({
    comprobaciones: z.record(
      z.string(),
      z.union([z.string().min(1), z.object({ no_aplica: z.string().min(1) })]),
    ),
  })
  .parse(JSON.parse(readFileSync(process.argv[2] ?? 'comprobaciones.json', 'utf8')));

const resumen: string[] = [];
let ejecutadas = 0;
let fallos = 0;
for (const [nombre, valor] of Object.entries(comprobaciones)) {
  if (typeof valor !== 'string') {
    resumen.push(`– ${nombre}: no aplica: ${valor.no_aplica}`);
    continue;
  }
  console.log(`\n=== ${nombre}: ${valor}`);
  ejecutadas++;
  const bien = spawnSync(valor, { shell: true, stdio: 'inherit' }).status === 0;
  if (!bien) fallos++;
  resumen.push(`${bien ? '✔' : '✘'} ${nombre}`);
}

console.log(`\n${resumen.join('\n')}`);
// Una lista vacía no demuestra nada: cuenta como fallo.
if (fallos > 0 || ejecutadas === 0) {
  console.error('RESULTADO: FALLO');
  process.exitCode = 1;
} else console.log('RESULTADO: CORRECTO');
