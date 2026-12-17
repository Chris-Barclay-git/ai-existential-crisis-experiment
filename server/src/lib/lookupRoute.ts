import type { Request, RequestHandler } from 'express'
import { NO_STORE } from '../data/cacheSettings'

// The short messages a lookup route can send back.
export interface LookupMessages {
  invalid: string // 400: the address asked for something that can't exist
  notFound: string // 404: nothing to show there
  failed: string // 502: the database failed
}

// Makes a route that looks one thing up from the address, such as a debate by its id.
// `readKey` reads what to look up, or null when the address is malformed (400); `find`
// gives back the thing, or null when there is nothing the site may show (404). Success
// is sent as JSON with the given Cache-Control header. Errors are short JSON with no-store,
// so they are never cached, and a failure's details go to the server log only.
export function lookupRoute<K, T>(
  readKey: (request: Request) => K | null,
  find: (key: K) => Promise<T | null>,
  messages: LookupMessages,
  cacheControl: string,
): RequestHandler {
  return async (request, response) => {
    const key = readKey(request)
    if (key === null) {
      response
        .status(400)
        .set('Cache-Control', NO_STORE)
        .json({ error: messages.invalid })
      return
    }
    try {
      const found = await find(key)
      if (found === null) {
        response
          .status(404)
          .set('Cache-Control', NO_STORE)
          .json({ error: messages.notFound })
        return
      }
      response.set('Cache-Control', cacheControl).json(found)
    } catch (error) {
      console.error(messages.failed, error)
      response
        .status(502)
        .set('Cache-Control', NO_STORE)
        .json({ error: messages.failed })
    }
  }
}
