import express from 'express'

// Builds the Express app. Later tickets pass in the data getters (getVaults, getDebate...),
// so the routes can be tested without a database, as in KiwiWatch.
export function createApp() {
  const app = express()

  // GET /api/health -> { status: 'ok' }, so we can check the server is up.
  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  return app
}
