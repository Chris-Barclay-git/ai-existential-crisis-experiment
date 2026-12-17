import { describe, it, expect } from 'vitest'
import { turnWordCap } from '../runner/turnWordCap'

describe('turnWordCap', () => {
  it('allows the full 100 words while the budget has room', () => {
    // Arrange
    const used = [0, 95, 150]

    // Act
    const caps = used.map(turnWordCap)

    // Assert
    expect(caps).toEqual([100, 100, 100])
  })

  it('allows only the words left once fewer than 100 remain', () => {
    // Arrange
    const used = [180, 249, 250]

    // Act
    const caps = used.map(turnWordCap)

    // Assert
    expect(caps).toEqual([70, 1, 0])
  })

  it('never goes below 0 for a bot that went over', () => {
    // Arrange
    const used = 262

    // Act
    const cap = turnWordCap(used)

    // Assert
    expect(cap).toBe(0)
  })
})
