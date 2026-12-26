import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  i18n: { locales: ['es', 'eu'], defaultLocale: 'es' },
  // Astro calcula la política de contenido: el navegador solo ejecuta lo que genera esta web.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
});
