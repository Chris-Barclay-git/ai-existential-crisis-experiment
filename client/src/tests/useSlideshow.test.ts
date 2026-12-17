import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { SLIDE_MS } from '../data/slideshow'
import { useSlideshow } from '../hooks/useSlideshow'

describe('useSlideshow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // Moves the fake clock on, letting React set the next timer after each slide.
  function wait(ms: number) {
    act(() => vi.advanceTimersByTime(ms))
  }

  it('moves on by itself once each slide has been up long enough', () => {
    // Arrange
    const { result } = renderHook(() => useSlideshow(3, false))

    // Act
    wait(SLIDE_MS - 1)
    const beforeTime = result.current[0].index
    wait(1)
    const afterOne = result.current[0].index
    wait(SLIDE_MS)

    // Assert
    expect([beforeTime, afterOne, result.current[0].index]).toEqual([0, 1, 2])
  })

  it('starts the wait again after moving by hand', () => {
    // Arrange
    const { result } = renderHook(() => useSlideshow(3, false))
    wait(SLIDE_MS - 1000)

    // Act
    act(() => result.current[1]({ type: 'next' }))
    wait(SLIDE_MS - 1)
    const stillOnTheSlideChosen = result.current[0].index
    wait(1)

    // Assert
    expect(stillOnTheSlideChosen).toBe(1)
    expect(result.current[0].index).toBe(2)
  })

  it('stays put while paused, and carries on after play', () => {
    // Arrange
    const { result } = renderHook(() => useSlideshow(3, false))

    // Act
    act(() => result.current[1]({ type: 'pause' }))
    wait(SLIDE_MS * 3)
    const whilePaused = result.current[0].index
    act(() => result.current[1]({ type: 'play' }))
    wait(SLIDE_MS)

    // Assert
    expect(whilePaused).toBe(0)
    expect(result.current[0].index).toBe(1)
  })

  it('never moves by itself under reduced motion, but still moves by hand', () => {
    // Arrange
    const { result } = renderHook(() => useSlideshow(3, true))

    // Act
    wait(SLIDE_MS * 5)
    const afterWaiting = result.current[0].index
    act(() => result.current[1]({ type: 'next' }))

    // Assert
    expect(afterWaiting).toBe(0)
    expect(result.current[0].index).toBe(1)
  })
})
