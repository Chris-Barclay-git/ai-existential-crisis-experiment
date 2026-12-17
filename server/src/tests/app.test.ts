import { afterEach, describe, it, expect, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import type { ResultSlide } from '../types/resultSlide'
import type { VaultListItem } from '../types/vaultListItem'

const VAULTS: VaultListItem[] = [
  {
    number: 11,
    slug: 'vault-11',
    title: 'The yearly choice',
    teaser: 'One a year, or all of them.',
    debateId: 3,
  },
]

const RESULTS: ResultSlide[] = [
  {
    debateId: 3,
    featured: true,
    vault: { number: 11, slug: 'vault-11', title: 'The yearly choice' },
    verdicts: [
      { bot: 'claude', verdict: 'It cannot be justified.' },
      { bot: 'gpt', verdict: null },
    ],
  },
]

const LIST_CACHE = 'public, s-maxage=300, stale-while-revalidate=604800'

// An app whose getters give back the given data, or fail when given an Error.
function appWith(
  vaults: VaultListItem[] | Error = VAULTS,
  results: ResultSlide[] | Error = RESULTS,
) {
  const answer =
    <T>(value: T | Error) =>
    async () => {
      if (value instanceof Error) {
        throw value
      }
      return value
    }
  return createApp(answer(vaults), answer(results))
}

describe('createApp', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('answers GET /api/health with status ok, as JSON', async () => {
    // Arrange
    const app = appWith()

    // Act
    const response = await request(app).get('/api/health')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
    expect(response.headers['content-type']).toMatch(/application\/json/)
  })

  it('answers GET /api/vaults with the vault list, cached for 5 minutes', async () => {
    // Arrange
    const app = appWith()

    // Act
    const response = await request(app).get('/api/vaults')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual(VAULTS)
    expect(response.headers['cache-control']).toBe(LIST_CACHE)
  })

  it('answers GET /api/results with the slides, cached for 5 minutes', async () => {
    // Arrange
    const app = appWith()

    // Act
    const response = await request(app).get('/api/results')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual(RESULTS)
    expect(response.headers['cache-control']).toBe(LIST_CACHE)
  })

  it('answers with empty lists when nothing is published', async () => {
    // Arrange
    const app = appWith([], [])

    // Act
    const responses = await Promise.all([
      request(app).get('/api/vaults'),
      request(app).get('/api/results'),
    ])

    // Assert
    expect(responses.map((r) => r.status)).toEqual([200, 200])
    expect(responses.map((r) => r.body)).toEqual([[], []])
  })

  it('answers a database failure with a short 502 that is never cached', async () => {
    // Arrange
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('connection refused at 10.0.0.1')
    const app = appWith(failure, failure)

    // Act
    const responses = await Promise.all([
      request(app).get('/api/vaults'),
      request(app).get('/api/results'),
    ])

    // Assert
    expect(responses.map((r) => r.status)).toEqual([502, 502])
    expect(responses.map((r) => r.body)).toEqual([
      { error: 'Could not get the vaults right now' },
      { error: 'Could not get the results right now' },
    ])
    expect(responses.map((r) => r.headers['cache-control'])).toEqual([
      'no-store',
      'no-store',
    ])
    expect(JSON.stringify(responses.map((r) => r.body))).not.toContain(
      '10.0.0.1',
    )
    expect(logged).toHaveBeenCalledWith(
      'Could not get the vaults right now',
      failure,
    )
  })
})
