import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Tests run in jsdom, a pretend browser, so components can be drawn without one.
  test: { environment: 'jsdom', setupFiles: ['./src/tests/setup.ts'] },
  server: {
    // While developing, the Vite server sends /api requests on to the Express server.
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
