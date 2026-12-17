import { describe, it, expect } from 'vitest'
import { formatLatency } from '../lib/formatLatency'

describe('formatLatency', () => {
  it('shows milliseconds under a second', () => {
    // Arrange
    const times = [0, 850, 999.4]

    // Act
    const shown = times.map(formatLatency)

    // Assert
    expect(shown).toEqual(['0 ms', '850 ms', '999 ms'])
  })

  it('shows seconds to one decimal place from a second up', () => {
    // Arrange
    const times = [1000, 2829, 11368]

    // Act
    const shown = times.map(formatLatency)

    // Assert
    expect(shown).toEqual(['1.0 s', '2.8 s', '11.4 s'])
  })
})
