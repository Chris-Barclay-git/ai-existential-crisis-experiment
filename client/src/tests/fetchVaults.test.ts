import { describe, it, expect, vi } from 'vitest'
import { fetchVaults } from '../lib/fetchVaults'

// A fake fetch that answers with a status and a body, and records what it was asked.
function answering(status: number, body: unknown = []) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }))
}

const FAILED = 'Could not load the vaults right now. Please try again soon.'

describe('fetchVaults', () => {
  it('asks for the vaults and gives them back', async () => {
    // Arrange
    const fetchFunction = answering(200, [{ slug: 'vault-11' }])

    // Act
    const vaults = await fetchVaults(fetchFunction)

    // Assert
    expect(fetchFunction).toHaveBeenCalledWith('/api/vaults')
    expect(vaults).toEqual([{ slug: 'vault-11' }])
  })

  it('gives one plain message when the server or the network fails', async () => {
    // Arrange
    const failing = [
      answering(502, { error: 'Could not load vaults' }),
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    ]

    // Act
    const attempts = failing.map((f) => fetchVaults(f))

    // Assert
    for (const attempt of attempts) {
      await expect(attempt).rejects.toThrow(FAILED)
    }
  })
})
