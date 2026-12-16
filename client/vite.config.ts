import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // passWithNoTests lets `npm run check` pass until ticket 2 adds the first tests.
  test: { environment: 'node', passWithNoTests: true },
  server: {
    // While developing, the Vite server sends /api requests on to the Express server.
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
