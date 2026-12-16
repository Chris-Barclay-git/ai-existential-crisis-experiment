import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // With a Postgres test database, files take turns, because each test empties it.
    fileParallelism: !process.env.TEST_DATABASE_URL,
  },
})
