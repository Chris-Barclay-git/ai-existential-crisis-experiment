import { describe, it, expect } from 'vitest'
import { initialReplayState } from '../lib/initialReplayState'

describe('initialReplayState', () => {
  it('starts with nothing shown, waiting for Play', () => {
    // Arrange
    const total = 12

    // Act
    const state = initialReplayState(total, false)

    // Assert
    expect(state).toEqual({
      shown: 0,
      total: 12,
      typing: false,
      status: 'ready',
      speed: 1,
    })
  })

  it('shows everything at once when the visitor prefers reduced motion', () => {
    // Arrange
    const total = 12

    // Act
    const state = initialReplayState(total, true)

    // Assert
    expect(state).toMatchObject({ shown: 12, status: 'done', typing: false })
  })

  it('counts a debate with no messages as already done', () => {
    // Arrange
    const total = 0

    // Act
    const state = initialReplayState(total, false)

    // Assert
    expect(state).toMatchObject({ shown: 0, status: 'done' })
  })
})
