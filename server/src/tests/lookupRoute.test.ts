import { afterEach, describe, it, expect, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import { lookupRoute } from '../lib/lookupRoute'

const MESSAGES = {
  invalid: 'Bad key',
  notFound: 'Nothing there',
  failed: 'Could not look it up',
}

// A one-route app that looks up /things/:key, where only "good" keys are well formed.
function appWith(find: (key: string) => Promise<unknown>) {
  const app = express()
  app.get(
    '/things/:key',
    lookupRoute(
      (req) =>
        String(req.params.key).startsWith('good')
          ? String(req.params.key)
          : null,
      find,
      MESSAGES,
      'max-age=1',
    ),
  )
  return app
}

describe('lookupRoute', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends what it found as JSON with the given cache header', async () => {
    // Arrange
    const app = appWith(async (key) => ({ key }))

    // Act
    const response = await request(app).get('/things/good-1')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ key: 'good-1' })
    expect(response.headers['cache-control']).toBe('max-age=1')
  })

  it('sends 400 with no-store for a malformed key, without looking it up', async () => {
    // Arrange
    const find = vi.fn(async () => ({}))
    const app = appWith(find)

    // Act
    const response = await request(app).get('/things/bad')

    // Assert
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'Bad key' })
    expect(response.headers['cache-control']).toBe('no-store')
    expect(find).not.toHaveBeenCalled()
  })

  it('sends 404 with no-store when there is nothing to show', async () => {
    // Arrange
    const app = appWith(async () => null)

    // Act
    const response = await request(app).get('/things/good-2')

    // Assert
    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'Nothing there' })
    expect(response.headers['cache-control']).toBe('no-store')
  })

  it('sends a short 502 with no-store, and logs the details, when the lookup fails', async () => {
    // Arrange
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('secret detail')
    const app = appWith(async () => {
      throw failure
    })

    // Act
    const response = await request(app).get('/things/good-3')

    // Assert
    expect(response.status).toBe(502)
    expect(response.body).toEqual({ error: 'Could not look it up' })
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.text).not.toContain('secret detail')
    expect(logged).toHaveBeenCalledWith('Could not look it up', failure)
  })
})
