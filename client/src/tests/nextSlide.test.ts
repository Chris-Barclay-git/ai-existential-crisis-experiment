import { describe, it, expect } from 'vitest'
import { nextSlide } from '../lib/nextSlide'
import type { SlideshowState } from '../types/slideshow'

// A slideshow of three slides, on a slide, moving by itself unless changed.
function at(
  index: number,
  changes: Partial<SlideshowState> = {},
): SlideshowState {
  return { index, count: 3, isPaused: false, isHeld: false, ...changes }
}

describe('nextSlide', () => {
  it('moves on one slide, wrapping from the last to the first', () => {
    // Arrange
    const states = [at(0), at(2)]

    // Act
    const results = states.map(
      (state) => nextSlide(state, { type: 'next' }).index,
    )

    // Assert
    expect(results).toEqual([1, 0])
  })

  it('moves back one slide, wrapping from the first to the last', () => {
    // Arrange
    const states = [at(2), at(0)]

    // Act
    const results = states.map(
      (state) => nextSlide(state, { type: 'previous' }).index,
    )

    // Assert
    expect(results).toEqual([1, 2])
  })

  it('moves on by itself on a tick, wrapping at the end', () => {
    // Arrange
    const states = [at(1), at(2)]

    // Act
    const results = states.map(
      (state) => nextSlide(state, { type: 'tick' }).index,
    )

    // Assert
    expect(results).toEqual([2, 0])
  })

  it('holds on a tick while paused or held', () => {
    // Arrange
    const paused = at(1, { isPaused: true })
    const held = at(1, { isHeld: true })

    // Act
    const results = [
      nextSlide(paused, { type: 'tick' }),
      nextSlide(held, { type: 'tick' }),
    ]

    // Assert
    expect(results).toEqual([paused, held])
  })

  it('still moves by hand while paused or held', () => {
    // Arrange
    const paused = at(1, { isPaused: true, isHeld: true })

    // Act
    const result = nextSlide(paused, { type: 'next' })

    // Assert
    expect(result).toEqual(at(2, { isPaused: true, isHeld: true }))
  })

  it('pauses and plays, holds and releases', () => {
    // Arrange
    const start = at(0)

    // Act
    const paused = nextSlide(start, { type: 'pause' })
    const played = nextSlide(paused, { type: 'play' })
    const held = nextSlide(start, { type: 'hold' })
    const released = nextSlide(held, { type: 'release' })

    // Assert
    expect([paused.isPaused, played.isPaused]).toEqual([true, false])
    expect([held.isHeld, released.isHeld]).toEqual([true, false])
  })

  it('never moves with one slide or none', () => {
    // Arrange
    const one = at(0, { count: 1 })
    const none = at(0, { count: 0 })

    // Act
    const results = (['next', 'previous', 'tick'] as const).flatMap((type) => [
      nextSlide(one, { type }).index,
      nextSlide(none, { type }).index,
    ])

    // Assert
    expect(results).toEqual([0, 0, 0, 0, 0, 0])
  })
})
