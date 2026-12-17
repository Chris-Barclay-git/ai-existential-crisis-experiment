import express from 'express'
import { DEBATE_CACHE, LIST_CACHE } from './data/cacheSettings'
import { jsonRoute } from './lib/jsonRoute'
import { lookupRoute } from './lib/lookupRoute'
import { parseDebateId } from './lib/parseDebateId'
import { parseVaultSlug } from './lib/parseVaultSlug'
import type { DebatePrompts } from './types/debatePrompts'
import type { DebateView } from './types/debateView'
import type { ResultSlide } from './types/resultSlide'
import type { VaultListItem } from './types/vaultListItem'

type GetVaults = () => Promise<VaultListItem[]>
type GetResults = () => Promise<ResultSlide[]>
type GetDebate = (id: number) => Promise<DebateView | null>
type GetPrompts = (id: number) => Promise<DebatePrompts | null>
type GetVaultDebate = (slug: string) => Promise<DebateView | null>

// What the debate routes say when an id is malformed or there is nothing to show.
const BAD_ID = 'The debate id must be a whole number above 0'
const NO_DEBATE = 'There is no published debate with that id'

// Builds the Express app. The data getters are passed in, so the routes are tested without
// a database, as in KiwiWatch. Every route only reads: there are no write routes.
export function createApp(
  getVaults: GetVaults,
  getResults: GetResults,
  getDebate: GetDebate,
  getPrompts: GetPrompts,
  getVaultDebate: GetVaultDebate,
) {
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

  // GET /api/vaults/:slug/debate -> the debate that vault's page shows. Cached for 5
  // minutes like the lists, because publishing can change which debate it is.
  app.get(
    '/api/vaults/:slug/debate',
    lookupRoute(
      (request) => parseVaultSlug(String(request.params.slug)),
      getVaultDebate,
      {
        invalid: 'That is not a vault address',
        notFound: 'That vault has no published debate',
        failed: 'Could not get the debate right now',
      },
      LIST_CACHE,
    ),
  )

  // GET /api/debates/:id -> one whole debate, without its prompts
  app.get(
    '/api/debates/:id',
    lookupRoute(
      (request) => parseDebateId(String(request.params.id)),
      getDebate,
      {
        invalid: BAD_ID,
        notFound: NO_DEBATE,
        failed: 'Could not get the debate right now',
      },
      DEBATE_CACHE,
    ),
  )

  // GET /api/debates/:id/prompts -> the rules and each turn's full prompt, loaded only
  // when a visitor opens "What this bot saw"
  app.get(
    '/api/debates/:id/prompts',
    lookupRoute(
      (request) => parseDebateId(String(request.params.id)),
      getPrompts,
      {
        invalid: BAD_ID,
        notFound: NO_DEBATE,
        failed: 'Could not get the prompts right now',
      },
      DEBATE_CACHE,
    ),
  )

  return app
}
