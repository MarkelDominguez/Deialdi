# Decisiones

Versiones, licencias y precios consultados el 2026-12-26 en las fuentes oficiales.

## Criterio

Markel pidió herramientas consolidadas, con soporte y de uso actual, y tener presente la seguridad a futuro.

## Herramientas

| Para qué                  | Herramienta              | Versión | Por qué                                                                       |
| ------------------------- | ------------------------ | ------- | ----------------------------------------------------------------------------- |
| Ejecutar las herramientas | Node.js                  | 26 LTS  | La que instaló Markel (26.15.1). Soporte hasta el 30-04-2029                  |
| Lenguaje                  | TypeScript               | 6.0.3   | La 7 ya existe, pero `@astrojs/check` y `typescript-eslint` aún no la admiten |
| Web                       | Astro                    | 7.5.3   | Genera páginas estáticas: rápidas y con poco que atacar                       |
| Validar los datos         | Zod                      | 4.6.7   | Rechaza datos con un formato inesperado                                       |
| Leer las fichas XML       | fast-xml-parser          | 5.12.2  | Las fichas del IVAP vienen en XML                                             |
| Pruebas unitarias         | Vitest                   | 5.1.2   | Compatible con Node 26                                                        |
| Pruebas en navegador      | Playwright               | 1.66.1  | Prueba la web como la usa una persona                                         |
| Accesibilidad             | axe-core para Playwright | 4.14.1  | Detecta fallos WCAG automatizables; no sustituye a la revisión manual         |
| Revisar el código         | ESLint                   | 10.17.0 | Avisa de errores habituales                                                   |
| Formato                   | Prettier                 | 3.10.3  | Mantiene un estilo único                                                      |
| Publicar                  | Wrangler                 | 4.177.0 | Herramienta oficial de Cloudflare                                             |

Licencias: MIT, Apache 2.0 y MPL 2.0. Permiten este uso.

## Infraestructura

- **Código y tareas diarias: GitHub y GitHub Actions.** Gratis en repositorios públicos; en privados incluye 12 $ de uso al mes.
- **Web: Cloudflare Workers, solo archivos estáticos.** Esas peticiones son gratuitas e ilimitadas.
- **Base de datos: ninguna por ahora.** Los datos son públicos y se regeneran cada día. Con cuentas, la candidata es Cloudflare D1.

## Datos

- Fuente principal: catálogo «OPE de otras administraciones públicas vascas» de Open Data Euskadi (CC BY 4.0: hay que citar la fuente).
- Reúne dos orígenes. Las fichas del **IVAP** revisadas traen titulación y perfil de euskera, como texto. De **Gazteaukera** se lee la página web de cada plaza, no su ficha de datos, que no trae requisitos y a veces solo un título equivocado.
- El catálogo de la Administración Autonómica se descarta: 5 registros, el último de 2018.
- Hay plazas repetidas con plazos distintos. Se unirán, se mostrará el plazo más temprano y se avisará de la diferencia.
- Medido el 2026-12-26: 9.353 registros desde 2013 y 145 con el plazo abierto. Tras quitar las de fuera y unir repetidas quedan 91, todas con su nivel de estudios.

### Reglas al preparar los datos

- **Repetidas:** se une una ficha del IVAP con una de Gazteaukera si coinciden organismo y puesto y sus plazos distan 7 días o menos. Si encajan varias, no se une ninguna. Se conservan los dos enlaces.
- **Euskera:** solo es «exigido» si la ficha lo dice. Un nivel suelto («El C1C1.») queda «sin confirmar», con su nivel. Perfiles 1, 2, 3 y 4 equivalen a B1, B2, C1 y C2.
- **Titulación:** se admiten todos los niveles que cita la ficha. Si no cita ninguno, se usa el grupo (A1, A2, C1…).
- **Zona:** se quitan las de otros territorios, salvo las de ministerios («estatal»), cuyo destino puede ser Euskadi. Si la fuente no dice dónde es, se muestra «sin confirmar»: por eso puede aparecer alguna de fuera.
- **Sin plazo:** se muestran si se publicaron en el último año o no se sabe cuándo. Las más antiguas se quitan: hay fichas de 2013 que nunca tuvieron plazo.
- **Freno:** no se genera nada si el catálogo trae menos de 5.000 registros, si más del 2 % tiene un formato inesperado o si falla más del 25 % de las fichas consultadas.
- **Título, cantidad y plazo:** se toman de la ficha de cada plaza. En Gazteaukera, el título del catálogo era de otra plaza o de otra cantidad en 68 de 98 fichas (2026-12-26). Desde entonces se toman de su página. Si no se puede leer, la plaza sale con el «título sin confirmar».
- **Registros sin plazo ni organismo:** en Gazteaukera se quitan solo si su página no habla de un empleo, y `npm run datos` dice cuántos. Había 12 el 2026-12-26: 11 cerrados y una vivienda compartida. Es una excepción, aprobada por Markel, a la regla de no ocultar plazas dudosas.
- **Requisitos de Gazteaukera:** se guarda solo el nivel de estudios. No se copia el texto, porque no consta que la licencia de los datos lo cubra. El euskera queda «sin confirmar»: pocas páginas lo dicen y es fácil malinterpretarlo.
- **Permisos (2026-12-26):** el `robots.txt` de Gazteaukera y del IVAP permite las páginas, pero excluye las fichas de datos (`/data/`) y los metadatos (`idxContent`) que enlaza el propio catálogo. Del IVAP se siguen usando. Pendiente: preguntar a Open Data Euskadi antes de publicar, con el texto de `docs/mensaje-open-data.md`.
- **Si Gazteaukera cambia el diseño:** la plaza sale con lo que diga el catálogo y el título sin confirmar. Si falla más del 25 %, no se genera nada y se conserva la lista anterior.
- **Contraste con las páginas (2026-12-26):** se abrieron las 133 enlazadas. Sin las 12 sin plazo, las 121 restantes coinciden en puesto, organismo y plazo. Dos se contradicen a sí mismas (Legazpi y Valle de Trápaga): se dejan con su enlace.
- **Cantidades distintas:** al unir una pareja vale la del IVAP. Hay un caso: traductores de la Diputación de Bizkaia, 4 en el IVAP y 5 en Gazteaukera, que incluye una reservada.
- No hay fecha de examen ni listas en las fichas revisadas: quedan fuera de la primera versión.

## Pantalla de plazas

- Lista única por fecha de cierre. Los días que quedan se calculan en el dispositivo, con la fecha de Euskadi: lo que ya ha cerrado desaparece aunque la web no se haya actualizado.
- Al filtrar hay tres resultados: «encajan», «podrían encajar» (falta un dato o depende de la plaza) y «no encajan», que no se muestran pero se cuentan.
- Un título superior sirve para plazas que piden menos. Se compara el nivel de estudios, no la carrera concreta: la página pide comprobarlo en la ficha.
- Al filtrar por zona, las del Gobierno Vasco sin destino concreto salen como «podrían encajar». Las estatales se ocultan salvo que se marque «Incluir plazas estatales», y el recuento dice cuántas hay ocultas. Lo decidió Markel, sabiendo que alguna podría tener destino en Euskadi.
- El perfil se guarda en el dispositivo (`localStorage`, clave `deialdi-perfil`). Sin JavaScript se ve la lista completa, sin filtros.
- **Favoritas:** se guardan en el dispositivo (clave `deialdi-guardadas`), con título, organismo, plazo y enlaces. Así se ven aunque la plaza ya no esté en los datos. Las cerradas siguen ahí hasta que la persona las quita, por decisión de Markel. No hay avisos de plazo: exigirían un plan nuevo.
- Las pruebas usan `tests/datos/convocatorias.json`: convocatorias públicas reales y casos difíciles. La web real usa `datos/convocatorias.json`.

## Seguridad

- Sin cuentas ni datos personales. El perfil se guarda solo en el dispositivo.
- Los datos externos se validan y se muestran como texto. Solo se admiten enlaces `https` a dominios oficiales de una lista.
- Cabeceras de seguridad en el archivo `_headers`, que Cloudflare aplica a los archivos estáticos.
- La política de contenido (CSP) la genera Astro dentro de cada página estática. Comprobado al compilar y en Chromium el 2026-12-26: no bloquea nada de la propia web.
- Astro 7.5.3 arrastra versiones con avisos de seguridad de `domutils` y `css-what`. Se fuerzan las corregidas en `overrides` de `package.json`; se quitará cuando Astro las incorpore.
- La clave de Cloudflare se guarda en los secretos de GitHub y solo permite publicar esta web.
- Si los datos llegan vacíos, incompletos o con un formato distinto, no se publica: sigue la versión anterior.

## Comprobaciones en GitHub

- Cada vez que se sube código, `.github/workflows/comprobaciones.yml` ejecuta las órdenes de `comprobaciones.json` con `scripts/comprobar.ts`. Es la misma lista que usa el equipo de Markel.
- La búsqueda de claves del comprobador del equipo no está en esa lista: se hace antes de cada commit, no en GitHub.
- Solo tiene permiso para leer el código y no usa claves. Las acciones oficiales van fijadas por su identificador: checkout 7.0.1 y setup-node 7.2.0, consultadas el 2026-12-26.

## Tarea de datos en GitHub

- `.github/workflows/datos.yml` descarga las convocatorias, compila la web y la revisa con `tests/web-real`. No publica nada ni usa claves.
- Se lanza a mano. La ejecución diaria se activará cuando responda Open Data Euskadi o se decida qué hacer sin respuesta; la publicación, cuando esté Cloudflare y probada la vuelta atrás.
- `tests/web-real` no está en `comprobaciones.json` porque necesita datos recién descargados.

## Publicación

- `wrangler.jsonc` publica solo los archivos de `dist/`, sin programa en el servidor. Las direcciones de prueba de cada versión están desactivadas porque serían visibles desde internet.
- El ensayo de `main` se hace en el equipo de Markel con `npm run ensayo`: es gratis y no expone nada.
- Dirección: `https://deialdi.empleo-euskadi.workers.dev`. No se debe cambiar cuando haya usuarios: las plazas guardadas en cada dispositivo no pasan a otra dirección.
- `.github/workflows/publicar.yml` publica a mano y solo desde `production`. Antes pasa todas las pruebas y después comprueba que la dirección real muestra lo publicado.
- Permite publicar la web o una página de «En preparación», que viene elegida para no publicar la web por error y sirve para ensayar la vuelta atrás.
- La clave de publicar la crea Markel, con permiso solo para este proyecto. Va directa a los secretos del entorno `production` de GitHub, que solo admite esa rama.
- Wrangler 4.177.0 avisa de que Cloudflare recomienda ahora otra herramienta, `cf`. Se mantiene Wrangler, que cubre lo que hace falta; se revisará si deja de tener soporte.

## Pendiente de comprobar

- Las tareas programadas de GitHub solo se ejecutan desde la rama predeterminada, pueden retrasarse y, en repositorios públicos, se desactivan tras 60 días sin actividad. Hay que decidir la rama predeterminada y montar una alerta externa.

## Quién aporta qué

Registro para la memoria del concurso.

- **Markel:** idea y problema que resuelve, público, prioridad del móvil, criterio para elegir herramientas y aprobación del plan (2026-12-26). Acepta mostrar las fichas sin plazo solo si se publicaron en el último año. Al revisar la lista detectó que los títulos y las cantidades no coincidían con los enlaces. Revisó y aprobó los textos en euskera, que había redactado la IA (2026-12-28), y eligió «baimena» para «licencia».
- **Claude Code (IA):** análisis de los datos y las bases, propuesta técnica, código, pruebas, textos en los dos idiomas, este documento y el esquema.
