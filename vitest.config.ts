import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.test.ts'],
    coverage: {
      // pantalla.ts necesita un navegador: la cubren las pruebas de tests/e2e.
      include: ['src/**/*.ts'],
      exclude: ['src/filtro/pantalla.ts'],
      reporter: ['text'],
    },
  },
});
