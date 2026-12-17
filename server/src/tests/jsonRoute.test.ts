import { afterEach, describe, it, expect, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import { jsonRoute } from '../lib/jsonRoute'

// A one-route app around jsonRoute.
function appWith(getData: () => Promise<unknown>) {
  const app = express()
  app.get('/thing', jsonRoute(getData, 'Could not get the thing', 'max-age=1'))
  return app
}

describe('jsonRoute', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends the data as JSON with the given cache header', async () => {
    // Arrange
    const app = appWith(async () => ({ a: 1 }))

    // Act
    const response = await request(app).get('/thing')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ a: 1 })
    expect(response.headers['cache-control']).toBe('max-age=1')
  })

  it('sends a short 502 with no-store, and logs the details, when the data fails', async () => {
    // Arrange
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('secret detail')
    const app = appWith(async () => {
      throw failure
    })

    // Act
    const response = await request(app).get('/thing')

    // Assert
    expect(response.status).toBe(502)
    expect(response.body).toEqual({ error: 'Could not get the thing' })
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.text).not.toContain('secret detail')
    expect(logged).toHaveBeenCalledWith('Could not get the thing', failure)
  })
})
