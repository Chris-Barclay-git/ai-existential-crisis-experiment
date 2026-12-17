import express from 'express'
import { LIST_CACHE } from './data/cacheSettings'
import { jsonRoute } from './lib/jsonRoute'
import type { ResultSlide } from './types/resultSlide'
import type { VaultListItem } from './types/vaultListItem'

type GetVaults = () => Promise<VaultListItem[]>
type GetResults = () => Promise<ResultSlide[]>

// Builds the Express app. The data getters are passed in, so the routes are tested without
// a database, as in KiwiWatch. Every route only reads: there are no write routes.
export function createApp(getVaults: GetVaults, getResults: GetResults) {
  const app = express()

  // GET /api/health -> { status: 'ok' }, so we can check the server is up.
  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  // GET /api/vaults -> each vault with a debate to show, and the debate its link opens
  app.get(
    '/api/vaults',
    jsonRoute(getVaults, 'Could not get the vaults right now', LIST_CACHE),
  )

  // GET /api/results -> one slide per vault with each bot's verdict, for the slideshow
  app.get(
    '/api/results',
    jsonRoute(getResults, 'Could not get the results right now', LIST_CACHE),
  )

  return app
}
