import { describe, it, expect } from 'vitest'
import { initialReplayState } from '../lib/initialReplayState'
import { replayDelay } from '../lib/replayDelay'
import type { ReplayState } from '../types/replay'

// A playing replay, changed as a test needs.
function aState(changes: Partial<ReplayState> = {}): ReplayState {
  return { ...initialReplayState(12, false), status: 'playing', ...changes }
}

describe('replayDelay', () => {
  it('waits longer while a bot types a longer reply, between 0.9 and 3.5 seconds', () => {
    // Arrange
    const typing = aState({ typing: true, shown: 4 })

    // Act
    const waits = [5, 60, 100, 400].map((words) => replayDelay(typing, words))

    // Assert
    expect(waits).toEqual([900, 1900, 2700, 3500])
  })

  it('pauses briefly between messages, and less before the first', () => {
    // Arrange
    const states = [aState({ shown: 0 }), aState({ shown: 5 })]

    // Act
    const waits = states.map((state) => replayDelay(state, 80))

    // Assert
    expect(waits).toEqual([300, 700])
  })

  it('divides every wait by the speed', () => {
    // Arrange
    const states = [
      aState({ typing: true, speed: 2 }),
      aState({ shown: 5, speed: 4 }),
    ]

    // Act
    const waits = states.map((state) => replayDelay(state, 60))

    // Assert
    expect(waits).toEqual([950, 175])
  })
})
