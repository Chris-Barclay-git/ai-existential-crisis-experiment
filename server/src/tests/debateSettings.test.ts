import { describe, it, expect } from 'vitest'
import {
  MAX_TOKENS,
  REASONING_EFFORT,
  RETRY_MAX_TOKENS,
} from '../data/debateSettings'

describe('debate settings', () => {
  it('uses an effort level every provider accepts', () => {
    // Arrange
    const sharedLevels = ['low', 'medium', 'high'] // the levels all four models offer

    // Act
    const accepted = sharedLevels.includes(REASONING_EFFORT)

    // Assert
    expect(accepted).toBe(true)
  })

  it('leaves room for thinking and gives the retry twice the room', () => {
    // Arrange
    const ceilings = { first: MAX_TOKENS, retry: RETRY_MAX_TOKENS }

    // Act
    const ratio = ceilings.retry / ceilings.first

    // Assert
    expect(ceilings.first).toBeGreaterThanOrEqual(4000)
    expect(ratio).toBe(2)
  })
})
