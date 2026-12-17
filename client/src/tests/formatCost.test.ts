import { describe, it, expect } from 'vitest'
import { formatCost } from '../lib/formatCost'

describe('formatCost', () => {
  it('shows four decimal places under a dollar', () => {
    // Arrange
    const costs = [0, 0.000168, 0.0222, 0.9999]

    // Act
    const shown = costs.map(formatCost)

    // Assert
    expect(shown).toEqual(['US$0.0000', 'US$0.0002', 'US$0.0222', 'US$0.9999'])
  })

  it('shows two decimal places from a dollar up', () => {
    // Arrange
    const costs = [1, 1.546, 4.12]

    // Act
    const shown = costs.map(formatCost)

    // Assert
    expect(shown).toEqual(['US$1.00', 'US$1.55', 'US$4.12'])
  })
})
