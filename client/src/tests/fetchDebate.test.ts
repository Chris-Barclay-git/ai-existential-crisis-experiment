import { describe, it, expect, vi } from 'vitest'
import { fetchDebate } from '../lib/fetchDebate'

// A fake fetch that answers with a status and a body, and records what it was asked.
function answering(status: number, body: unknown = {}) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }))
}

describe('fetchDebate', () => {
  it("asks for the vault's debate and gives it back", async () => {
    // Arrange
    const fetchFunction = answering(200, { vault: { slug: 'vault-11' } })

    // Act
    const debate = await fetchDebate('vault-11', fetchFunction)

    // Assert
    expect(fetchFunction).toHaveBeenCalledWith('/api/vaults/vault-11/debate')
    expect(debate).toEqual({ vault: { slug: 'vault-11' } })
  })

  it('makes an odd address safe before asking', async () => {
    // Arrange
    const fetchFunction = answering(200)

    // Act
    await fetchDebate('vault 11/../x', fetchFunction)

    // Assert
    expect(fetchFunction).toHaveBeenCalledWith(
      '/api/vaults/vault%2011%2F..%2Fx/debate',
    )
  })

  it('says there is no published debate when the server has none', async () => {
    // Arrange
    const fetchFunctions = [answering(404), answering(400)]

    // Act
    const attempts = fetchFunctions.map((f) => fetchDebate('vault-81', f))

    // Assert
    for (const attempt of attempts) {
      await expect(attempt).rejects.toThrow(
        'This vault has no published debate yet.',
      )
    }
  })

  it('says to try again soon when the server or the network fails', async () => {
    // Arrange
    const failing = [
      answering(502),
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    ]

    // Act
    const attempts = failing.map((f) => fetchDebate('vault-11', f))

    // Assert
    for (const attempt of attempts) {
      await expect(attempt).rejects.toThrow(
        'Could not load the debate right now. Please try again soon.',
      )
    }
  })
})
