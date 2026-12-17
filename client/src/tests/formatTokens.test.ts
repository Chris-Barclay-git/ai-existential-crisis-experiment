import { describe, it, expect } from 'vitest'
import { formatTokens } from '../lib/formatTokens'

describe('formatTokens', () => {
  it('separates thousands with commas', () => {
    // Arrange
    const counts = [0, 950, 1241, 1300000]

    // Act
    const shown = counts.map(formatTokens)

    // Assert
    expect(shown).toEqual(['0', '950', '1,241', '1,300,000'])
  })
})
