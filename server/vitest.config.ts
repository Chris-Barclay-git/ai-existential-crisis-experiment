import { defineConfig } from 'vitest/config'

// passWithNoTests lets `npm run check` pass until ticket 2 adds the first tests.
export default defineConfig({
  test: { environment: 'node', passWithNoTests: true },
})
