// The whole server with everything connected, but not yet listening for requests.
// index.ts starts it on your own computer (npm run dev). Later tickets connect the
// database here, and vercel.ts (ticket 28) hands the same app to Vercel.

import { createApp } from './app'

export const app = createApp()
