import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Solo en desarrollo: si API_PROXY_TARGET existe (.env.development.local),
  // las peticiones a /__api se reenvian a ese backend. Asi el navegador ve
  // el mismo origen y no hace falta abrir CORS en el backend.
  const proxy = env.API_PROXY_TARGET
    ? {
        '/__api': {
          target: env.API_PROXY_TARGET,
          changeOrigin: true,
          rewrite: (ruta) => ruta.replace(/^\/__api/, ''),
        },
      }
    : undefined

  return {
    plugins: [vue()],
    server: { proxy },
  }
})
