// The whole server with everything connected, but not yet listening for requests.
// index.ts starts it on your own computer (npm run dev), and vercel.ts (ticket 28) hands
// the same app to Vercel.

import { createApp } from './app'
import { createConnection } from './db/connection'
import { getDebate } from './db/getDebate'
import { getPrompts } from './db/getPrompts'
import { getResults } from './db/getResults'
import { getVaultDebate } from './db/getVaultDebate'
import { getVaults } from './db/getVaults'
import { withDatabase } from './lib/withDatabase'

// The site reads with DATABASE_URL: on Vercel, a Neon role that can only read. The server
// starts without it, and the routes that need the database answer with a short error.
const url = process.env.DATABASE_URL?.trim()
const db = url ? createConnection(url) : null

// Only on Chris's computer: show draft debates too, to read them before publishing.
const showDrafts = process.env.SHOW_DRAFTS === 'true'

export const app = createApp(
  withDatabase(db, (database) => getVaults(database, showDrafts)),
  withDatabase(db, (database) => getResults(database, showDrafts)),
  (id) => withDatabase(db, (database) => getDebate(database, id, showDrafts))(),
  (id) =>
    withDatabase(db, (database) => getPrompts(database, id, showDrafts))(),
  (slug) =>
    withDatabase(db, (database) =>
      getVaultDebate(database, slug, showDrafts),
    )(),
)
