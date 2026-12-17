import { describe, it, expect } from 'vitest'
import { MODEL_PRICES } from '../data/modelPrices'
import { worstCaseCallCost } from '../runner/worstCaseCallCost'

describe('worstCaseCallCost', () => {
  it('bills the input plus every token up to the ceiling as output', () => {
    // Arrange
    const fable = MODEL_PRICES['claude-fable-5-2']

    // Act
    const cost = worstCaseCallCost(fable, 2000, 4000)

    // Assert
    expect(cost).toBeCloseTo((2000 * 8 + 4000 * 40) / 1_000_000, 10)
  })
})
