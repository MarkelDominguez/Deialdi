# Ficha de sistema

Estado: publicada solo una página de «En preparación»; la web, todavía no. Actualizada el 2026-12-26.

## Dónde funciona y qué necesita

- **Usuarios:** navegador de móvil u ordenador. Versiones mínimas estimadas por las funciones que usa: Chrome 123, Firefox 120 y Safari 17.5 (2024). Probado solo en Chromium.
- **Desarrollo:** Node.js 26 LTS.
- **Servicios externos:** GitHub (código y tarea diaria), Cloudflare (web) y Open Data Euskadi, IVAP y Gazteaukera (datos).

## Cuentas y datos

- **GitHub:** cuenta MarkelDominguez. **Cloudflare:** cuenta de Markel, plan gratuito y sin tarjeta.
- **Claves:** la de Cloudflare irá en los secretos del entorno `production` de GitHub. Solo permite publicar `deialdi`. Se recomendó que caduque al año: Markel debe apuntar la fecha, porque ese día dejará de poder publicarse.
- **Datos guardados:** convocatorias públicas, regeneradas cada día.
- **Datos personales:** ninguno en nuestros sistemas. El perfil y las favoritas se quedan en el dispositivo; se pierden si se borran los datos del navegador. Cloudflare trata la dirección IP de las visitas para servir la web: un profesional debe confirmar qué hay que informar por el RGPD.

## Capacidad

- **Usuarios registrados:** no aplica, no hay cuentas.
- **Activos al día y simultáneos:** desconocido.
- **Tiempo de respuesta aceptable:** pendiente de acordar.
- **Qué se satura antes:** la tarea diaria, no la web (estimado: los archivos estáticos no tienen límite de peticiones). El usuario vería datos de días anteriores, con su fecha.

## Cuánto cuesta

| Situación                 | Al mes | Tipo                                                        |
| ------------------------- | ------ | ----------------------------------------------------------- |
| Ahora                     | 0 €    | Medida: no hay nada contratado                              |
| Primera versión publicada | 0 €    | Estimada con precios del 2026-12-26                         |
| Diez veces más visitas    | 0 €    | Estimada: las peticiones a archivos estáticos son gratuitas |

Dominio propio: opcional, precio sin comprobar.

## Si algo se rompe

- **Copias:** el código está en este equipo y en GitHub. Los datos se vuelven a descargar de la fuente.
- **Datos que se pueden perder:** ninguno propio. Si la fuente retira una convocatoria, desaparece también de la web.
- **Tiempo de recuperación:** desconocido. La vuelta atrás funcionó en el ensayo del 2026-12-26, pero no se anotó cuánto se tardó.
- **Pasos:** en Cloudflare, abrir **Workers & Pages → `deialdi` → Deployments**, buscar la versión anterior y pulsar **Rollback**. Después, abrir la web y comprobar que se ve bien.
- **Alertas:** pendientes: web caída, tarea diaria fallida y datos con más de dos días.
