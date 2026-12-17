import { describe, it, expect } from 'vitest'
import { wordsLeft } from '../runner/wordsLeft'

describe('wordsLeft', () => {
  it('takes the words used from the budget', () => {
    // Arrange
    const budget = 250

    // Act
    const left = wordsLeft(budget, 90)

    // Assert
    expect(left).toBe(160)
  })

  it('gives 0 when the budget is used up exactly', () => {
    // Arrange
    const budget = 250

    // Act
    const left = wordsLeft(budget, 250)

    // Assert
    expect(left).toBe(0)
  })

  it('never goes below 0 when more words were used than the budget', () => {
    // Arrange
    const budget = 250

    // Act
    const left = wordsLeft(budget, 253)

    // Assert
    expect(left).toBe(0)
  })
})
