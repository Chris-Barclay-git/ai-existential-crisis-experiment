import { describe, it, expect } from 'vitest'
import { initialReplayState } from '../lib/initialReplayState'
import { nextReplayState } from '../lib/nextReplayState'
import type { ReplayEvent, ReplayState } from '../types/replay'

// A replay of a 3-message debate, changed as a test needs.
function aState(changes: Partial<ReplayState> = {}): ReplayState {
  return { ...initialReplayState(3, false), ...changes }
}

// Sends several events in a row.
function after(state: ReplayState, ...events: ReplayEvent[]): ReplayState {
  return events.reduce(nextReplayState, state)
}

const tick: ReplayEvent = { type: 'tick' }

describe('nextReplayState', () => {
  it('starts playing on play, then shows each bot typing before its message', () => {
    // Arrange
    const ready = aState()

    // Act
    const steps = [
      after(ready, { type: 'play' }),
      after(ready, { type: 'play' }, tick),
      after(ready, { type: 'play' }, tick, tick),
      after(ready, { type: 'play' }, tick, tick, tick),
    ]

    // Assert
    expect(steps.map((s) => [s.status, s.shown, s.typing])).toEqual([
      ['playing', 0, false],
      ['playing', 0, true],
      ['playing', 1, false],
      ['playing', 1, true],
    ])
  })

  it('is done once the last message is shown', () => {
    // Arrange
    const lastTyping = aState({ status: 'playing', shown: 2, typing: true })

    // Act
    const state = nextReplayState(lastTyping, tick)

    // Assert
    expect(state).toMatchObject({ shown: 3, typing: false, status: 'done' })
  })

  it('stops where it is on pause, ignores ticks, and resumes on play', () => {
    // Arrange
    const playing = aState({ status: 'playing', shown: 1, typing: true })

    // Act
    const paused = nextReplayState(playing, { type: 'pause' })
    const ticked = nextReplayState(paused, tick)
    const resumed = nextReplayState(ticked, { type: 'play' })

    // Assert
    expect(paused).toMatchObject({ status: 'paused', shown: 1, typing: true })
    expect(ticked).toBe(paused)
    expect(resumed).toMatchObject({ status: 'playing', shown: 1, typing: true })
  })

  it('ignores ticks before it has started and after it is done', () => {
    // Arrange
    const ready = aState()
    const done = aState({ status: 'done', shown: 3 })

    // Act
    const states = [nextReplayState(ready, tick), nextReplayState(done, tick)]

    // Assert
    expect(states).toEqual([ready, done])
  })

  it('shows every message at once on skip', () => {
    // Arrange
    const playing = aState({ status: 'playing', shown: 1, typing: true })

    // Act
    const state = nextReplayState(playing, { type: 'skip' })

    // Assert
    expect(state).toMatchObject({ shown: 3, typing: false, status: 'done' })
  })

  it('clears the chat and plays from the start on restart, or on play once done', () => {
    // Arrange
    const done = aState({ status: 'done', shown: 3, speed: 2 })

    // Act
    const states = [
      nextReplayState(done, { type: 'restart' }),
      nextReplayState(done, { type: 'play' }),
    ]

    // Assert
    for (const state of states) {
      expect(state).toEqual({
        shown: 0,
        total: 3,
        typing: false,
        status: 'playing',
        speed: 2,
      })
    }
  })

  it('changes speed without stopping or losing its place', () => {
    // Arrange
    const playing = aState({ status: 'playing', shown: 2, typing: true })

    // Act
    const state = nextReplayState(playing, { type: 'speed', speed: 4 })

    // Assert
    expect(state).toEqual({ ...playing, speed: 4 })
  })

  it('pauses only a playing replay', () => {
    // Arrange
    const ready = aState()

    // Act
    const state = nextReplayState(ready, { type: 'pause' })

    // Assert
    expect(state).toBe(ready)
  })
})
