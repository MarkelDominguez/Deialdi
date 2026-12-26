# Datos de este proyecto

Las reglas generales están en `/etc/claude-code/CLAUDE.md`.

- Objetivo: que quien busca empleo público en Euskadi encuentre las plazas que encajan con su titulación, su euskera y su zona, y no se le pase el plazo.
- Nivel y motivo: **Expuesto**. Se accede desde internet, sin cuentas ni datos personales. Pasa a **Crítico** si se añaden cuentas, avisos por correo o notificaciones: exige un plan nuevo.
- Usuarios previstos: personas interesadas en oposiciones, sobre todo desde el móvil. Cantidad: desconocida.
- Tecnología elegida y motivo: Astro y TypeScript, web estática en Cloudflare, tareas en GitHub Actions. Ver `docs/decisiones.md`.
- Gasto mensual máximo aprobado: 0 €.
- Orden para arrancarlo: `npm install` la primera vez y `npm run dev`. Se abre en `http://localhost:4321`.
- Descargar las convocatorias: `npm run datos`. Quedan en `datos/convocatorias.json`, fuera de Git. Necesita acceso a `euskadi.eus`: lo lanza Markel, el aislamiento de Claude no llega.
- Navegador de pruebas: se guarda en `.playwright/`, con `PLAYWRIGHT_BROWSERS_PATH=.playwright npx playwright install --only-shell chromium`.
- Entorno de `main` similar a producción: `npm run ensayo`, que simula Cloudflare en este equipo. Se abre en `http://localhost:8787` y no es accesible desde internet.
- Cómo se publica y cómo se vuelve atrás: con la tarea «Publicar» de GitHub, a mano y desde `production`. Para volver atrás, en el panel de Cloudflare se abre `deialdi` → Deployments, y en la versión anterior se pulsa Rollback. Las dos cosas se ensayaron el 2026-12-26 con la página «En preparación».

## Reglas propias

- Un requisito o un plazo dudoso nunca oculta una plaza: se muestra como «sin confirmar». Excepciones aprobadas: los registros de Gazteaukera sin plazo ni organismo cuya página no es de un empleo y, al filtrar por zona, las plazas estatales, que se cuentan y se muestran con una casilla.
- Toda plaza enlaza a su fuente oficial.
- Los datos descargados son texto sin validar: no se inserta su HTML en la página.
- La interfaz está en castellano y euskera. El euskera lo revisa una persona que lo domine.
- Concurso Open Data Euskadi: entrega prevista el 22 de enero de 2027. Hay que declarar el uso de IA: anota en `docs/decisiones.md` qué decide y aporta Markel, sin exagerarlo.
