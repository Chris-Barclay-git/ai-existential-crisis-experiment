import { describe, it, expect, vi } from 'vitest'
import { fetchPrompts } from '../lib/fetchPrompts'

// A fake fetch that answers with a status and a body, and records what it was asked.
function answering(status: number, body: unknown = {}) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }))
}

const FAILED =
  'Could not load what this bot saw right now. Please try again soon.'

describe('fetchPrompts', () => {
  it("asks for the debate's prompts and gives them back", async () => {
    // Arrange
    const fetchFunction = answering(200, {
      systemPrompt: 'The rules.',
      turns: [],
    })

    // Act
    const prompts = await fetchPrompts(7, fetchFunction)

    // Assert
    expect(fetchFunction).toHaveBeenCalledWith('/api/debates/7/prompts')
    expect(prompts).toEqual({ systemPrompt: 'The rules.', turns: [] })
  })

  it('gives one plain message when the server says no or fails', async () => {
    // Arrange
    const fetchFunctions = [answering(404), answering(502)]

    // Act
    const attempts = fetchFunctions.map((f) => fetchPrompts(7, f))

    // Assert
    for (const attempt of attempts) {
      await expect(attempt).rejects.toThrow(FAILED)
    }
  })

  it('gives the same message when the network fails', async () => {
    // Arrange
    const fetchFunction = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })

    // Act
    const attempt = fetchPrompts(7, fetchFunction)

    // Assert
    await expect(attempt).rejects.toThrow(FAILED)
  })
})
