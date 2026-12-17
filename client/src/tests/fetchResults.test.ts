import { describe, it, expect, vi } from 'vitest'
import { fetchResults } from '../lib/fetchResults'

// A fake fetch that answers with a status and a body, and records what it was asked.
function answering(status: number, body: unknown = []) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }))
}

const FAILED = 'Could not load the results right now. Please try again soon.'

describe('fetchResults', () => {
  it('asks for the results and gives them back', async () => {
    // Arrange
    const fetchFunction = answering(200, [{ debateId: 1 }])

    // Act
    const slides = await fetchResults(fetchFunction)

    // Assert
    expect(fetchFunction).toHaveBeenCalledWith('/api/results')
    expect(slides).toEqual([{ debateId: 1 }])
  })

  it('gives back an empty list when nothing is published yet', async () => {
    // Arrange
    const fetchFunction = answering(200, [])

    // Act
    const slides = await fetchResults(fetchFunction)

    // Assert
    expect(slides).toEqual([])
  })

  it('gives one plain message when the server or the network fails', async () => {
    // Arrange
    const failing = [
      answering(502, { error: 'Could not load results' }),
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    ]

    // Act
    const attempts = failing.map((f) => fetchResults(f))

    // Assert
    for (const attempt of attempts) {
      await expect(attempt).rejects.toThrow(FAILED)
    }
  })
})
