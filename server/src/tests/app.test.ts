import { afterEach, describe, it, expect, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import type { DebatePrompts } from '../types/debatePrompts'
import type { DebateView } from '../types/debateView'
import type { ResultSlide } from '../types/resultSlide'
import type { VaultListItem } from '../types/vaultListItem'

const VAULTS: VaultListItem[] = [
  {
    kind: 'vault',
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
    vault: {
      kind: 'vault',
      number: 11,
      slug: 'vault-11',
      title: 'The yearly choice',
    },
    verdicts: [
      { bot: 'claude', verdict: 'It cannot be justified.' },
      { bot: 'gpt', verdict: null },
    ],
    highlights: [{ title: 'Is it fair?', text: 'Claude and GPT disagreed.' }],
  },
]

const LIST_CACHE = 'public, s-maxage=300, stale-while-revalidate=604800'

// A small debate, standing in for a real one: the routes only pass it on.
const DEBATE = { debate: { id: 3 }, messages: [] } as unknown as DebateView
const PROMPTS: DebatePrompts = { systemPrompt: 'The rules.', turns: [] }

const DEBATE_CACHE = 'public, s-maxage=86400, stale-while-revalidate=604800'

// What each getter gives back, or an Error to make it fail.
interface Answers {
  vaults: VaultListItem[] | Error
  results: ResultSlide[] | Error
  debate: DebateView | null | Error
  prompts: DebatePrompts | null | Error
  vaultDebate: DebateView | null | Error
}

// An app whose getters give back the given answers, recording what each lookup was asked.
function appWith(answers: Partial<Answers> = {}) {
  const all: Answers = {
    vaults: VAULTS,
    results: RESULTS,
    debate: DEBATE,
    prompts: PROMPTS,
    vaultDebate: DEBATE,
    ...answers,
  }
  const asked: (number | string)[] = []
  const answer =
    <T>(value: T | Error) =>
    async (key?: number | string) => {
      if (key !== undefined) {
        asked.push(key)
      }
      if (value instanceof Error) {
        throw value
      }
      return value
    }
  const app = createApp(
    answer(all.vaults),
    answer(all.results),
    answer(all.debate),
    answer(all.prompts),
    answer(all.vaultDebate),
  )
  return { app, asked }
}

describe('createApp', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('answers GET /api/health with status ok, as JSON', async () => {
    // Arrange
    const { app } = appWith()

    // Act
    const response = await request(app).get('/api/health')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
    expect(response.headers['content-type']).toMatch(/application\/json/)
  })

  it('answers GET /api/vaults with the vault list, cached for 5 minutes', async () => {
    // Arrange
    const { app } = appWith()

    // Act
    const response = await request(app).get('/api/vaults')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual(VAULTS)
    expect(response.headers['cache-control']).toBe(LIST_CACHE)
  })

  it('answers GET /api/results with the slides, cached for 5 minutes', async () => {
    // Arrange
    const { app } = appWith()

    // Act
    const response = await request(app).get('/api/results')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual(RESULTS)
    expect(response.headers['cache-control']).toBe(LIST_CACHE)
  })

  it('answers with empty lists when nothing is published', async () => {
    // Arrange
    const { app } = appWith({ vaults: [], results: [] })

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
    const { app } = appWith({ vaults: failure, results: failure })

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

  it('answers GET /api/debates/:id with the debate, cached for a day', async () => {
    // Arrange
    const { app, asked } = appWith()

    // Act
    const response = await request(app).get('/api/debates/3')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual(DEBATE)
    expect(response.headers['cache-control']).toBe(DEBATE_CACHE)
    expect(asked).toEqual([3])
  })

  it('answers GET /api/debates/:id/prompts with the prompts, cached for a day', async () => {
    // Arrange
    const { app, asked } = appWith()

    // Act
    const response = await request(app).get('/api/debates/3/prompts')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual(PROMPTS)
    expect(response.headers['cache-control']).toBe(DEBATE_CACHE)
    expect(asked).toEqual([3])
  })

  it('answers GET /api/vaults/:slug/debate with that vault’s debate, cached for 5 minutes', async () => {
    // Arrange
    const { app, asked } = appWith()

    // Act
    const response = await request(app).get('/api/vaults/vault-11/debate')

    // Assert
    expect(response.status).toBe(200)
    expect(response.body).toEqual(DEBATE)
    expect(response.headers['cache-control']).toBe(LIST_CACHE)
    expect(asked).toEqual(['vault-11'])
  })

  it('answers a debate id that is not a whole number above 0 with 400, asking nothing', async () => {
    // Arrange
    const { app, asked } = appWith()
    const paths = [
      '/api/debates/abc',
      '/api/debates/0',
      '/api/debates/-1',
      '/api/debates/1.5',
      '/api/debates/abc/prompts',
    ]

    // Act
    const responses = await Promise.all(
      paths.map((path) => request(app).get(path)),
    )

    // Assert
    for (const response of responses) {
      expect(response.status).toBe(400)
      expect(response.body).toEqual({
        error: 'The debate id must be a whole number above 0',
      })
      expect(response.headers['cache-control']).toBe('no-store')
    }
    expect(asked).toEqual([])
  })

  it('answers a malformed vault address with 400, asking nothing', async () => {
    // Arrange
    const { app, asked } = appWith()

    // Act
    const response = await request(app).get('/api/vaults/Vault_11/debate')

    // Assert
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'That is not a vault address' })
    expect(asked).toEqual([])
  })

  it('answers 404, never cached, for a missing, running or unpublished debate', async () => {
    // Arrange
    const { app } = appWith({ debate: null, prompts: null, vaultDebate: null })

    // Act
    const responses = await Promise.all([
      request(app).get('/api/debates/999'),
      request(app).get('/api/debates/999/prompts'),
      request(app).get('/api/vaults/vault-404/debate'),
    ])

    // Assert
    expect(responses.map((r) => r.status)).toEqual([404, 404, 404])
    expect(responses.map((r) => r.body)).toEqual([
      { error: 'There is no published debate with that id' },
      { error: 'There is no published debate with that id' },
      { error: 'That vault has no published debate' },
    ])
    expect(responses.map((r) => r.headers['cache-control'])).toEqual([
      'no-store',
      'no-store',
      'no-store',
    ])
  })

  it('answers a database failure on a debate route with a short 502', async () => {
    // Arrange
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('connection refused')
    const { app } = appWith({
      debate: failure,
      prompts: failure,
      vaultDebate: failure,
    })

    // Act
    const responses = await Promise.all([
      request(app).get('/api/debates/3'),
      request(app).get('/api/debates/3/prompts'),
      request(app).get('/api/vaults/vault-11/debate'),
    ])

    // Assert
    expect(responses.map((r) => r.status)).toEqual([502, 502, 502])
    expect(responses.map((r) => r.body)).toEqual([
      { error: 'Could not get the debate right now' },
      { error: 'Could not get the prompts right now' },
      { error: 'Could not get the debate right now' },
    ])
  })
})
