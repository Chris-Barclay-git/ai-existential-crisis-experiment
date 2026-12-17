import type { RequestHandler } from 'express'
import { NO_STORE } from '../data/cacheSettings'

// Makes a route that sends back whatever `getData` gives, as JSON, with the given
// Cache-Control header. If getting the data fails, the browser gets a 502 ("an outside
// service failed", here the database) with a short message and no-store, so the error is
// never cached, and the details go to the server log only, never a stack trace.
export function jsonRoute<T>(
  getData: () => Promise<T>,
  errorMessage: string,
  cacheControl: string,
): RequestHandler {
  return async (_request, response) => {
    try {
      const data = await getData()
      response.set('Cache-Control', cacheControl).json(data)
    } catch (error) {
      console.error(errorMessage, error)
      response
        .status(502)
        .set('Cache-Control', NO_STORE)
        .json({ error: errorMessage })
    }
  }
}
