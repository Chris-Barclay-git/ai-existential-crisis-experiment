import { describe, it, expect } from 'vitest'
import { contrastRatio } from '../lib/contrastRatio'

describe('contrastRatio', () => {
  it('gives 21 for black on white and 1 for a colour on itself', () => {
    // Arrange
    const pairs = [
      ['#000000', '#ffffff'],
      ['#1d4ed8', '#1d4ed8'],
    ]

    // Act
    const ratios = pairs.map(([a, b]) => contrastRatio(a, b))

    // Assert
    expect(ratios[0]).toBeCloseTo(21, 5)
    expect(ratios[1]).toBeCloseTo(1, 5)
  })

  it('gives the same answer whichever colour comes first', () => {
    // Arrange
    const [a, b] = ['#c2410c', '#ffffff']

    // Act
    const ratios = [contrastRatio(a, b), contrastRatio(b, a)]

    // Assert
    expect(ratios[0]).toBeCloseTo(ratios[1], 10)
    expect(ratios[0]).toBeCloseTo(5.18, 2)
  })
})
