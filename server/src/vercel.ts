import { app } from './liveApp'

// What Vercel runs for every /api request. Vercel passes each request to the Express app,
// and serves the built site itself, so there's no listening or static files here.
// scripts/build-vercel.mjs packs this file and everything it uses into one file.
export default app
