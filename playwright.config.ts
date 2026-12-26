import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: true,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4321' },
  projects: [
    { name: 'movil', use: { ...devices['Pixel 7'] } },
    { name: 'ordenador', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    // Sin --ignore-lock, Astro pasa a segundo plano si lo lanza un asistente y Playwright lo da por cerrado.
    command:
      'DATOS=tests/datos/convocatorias.json npm run build && npm run preview -- --host 127.0.0.1 --port 4321 --ignore-lock',
    url: 'http://127.0.0.1:4321',
    reuseExistingServer: false,
  },
});
