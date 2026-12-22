import { defineConfig, devices } from '@playwright/test';

// Tests de extremo a extremo de los recorridos clave. La API va simulada
// (e2e/apiFalsa.js): el servidor de Vite apunta a /__mock y cada test responde
// por su cuenta, asi nunca se toca la base de datos de produccion ni RAWG.
const PUERTO = 5199;

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',

  use: {
    baseURL: `http://localhost:${PUERTO}`,
    // el idioma de la interfaz sale del navegador: las pruebas van en ingles
    // salvo las que eligen el espanol
    locale: 'en-US',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
  ],

  webServer: {
    command: `npx vite --port ${PUERTO} --strictPort`,
    url: `http://localhost:${PUERTO}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_API_URL: '/__mock', API_PROXY_TARGET: '', VITE_GOOGLE_CLIENT_ID: 'cliente-de-pruebas' },
  },
});
