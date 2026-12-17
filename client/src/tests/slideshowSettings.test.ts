import { describe, it, expect } from 'vitest'
import { SLIDE_MS } from '../data/slideshow'

describe('SLIDE_MS', () => {
  it('keeps each slide up for at least half a minute, so three points can be read', () => {
    // Arrange
    const halfAMinute = 30_000

    // Act
    const time = SLIDE_MS

    // Assert
    expect(time).toBeGreaterThanOrEqual(halfAMinute)
  })
})
