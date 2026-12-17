import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useReplay } from '../hooks/useReplay'
import type { Message } from '../types/debate'

// Two short messages; only their word counts matter to the timing.
const MESSAGES = [{ words: 10 }, { words: 10 }] as Message[]

describe('useReplay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('does nothing until Play, then types and shows each message on its own clock', () => {
    // Arrange
    const { result } = renderHook(() => useReplay(MESSAGES, false))
    act(() => vi.advanceTimersByTime(10_000))
    const beforePlay = result.current[0].shown

    // Act
    act(() => result.current[1]({ type: 'play' }))
    act(() => vi.advanceTimersByTime(300)) // the pause before the first message
    const typing = result.current[0].typing
    act(() => vi.advanceTimersByTime(900)) // a 10-word reply takes 0.9 s to "type"
    const shownOne = result.current[0].shown

    // Assert
    expect(beforePlay).toBe(0)
    expect(typing).toBe(true)
    expect(shownOne).toBe(1)
  })

  it('plays to the end and stops there', () => {
    // Arrange
    const { result } = renderHook(() => useReplay(MESSAGES, false))

    // Act
    act(() => result.current[1]({ type: 'play' }))
    for (let step = 0; step < 6; step++) {
      act(() => vi.advanceTimersByTime(5_000))
    }

    // Assert
    expect(result.current[0]).toMatchObject({ shown: 2, status: 'done' })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops the clock while paused', () => {
    // Arrange
    const { result } = renderHook(() => useReplay(MESSAGES, false))
    act(() => result.current[1]({ type: 'play' }))

    // Act
    act(() => result.current[1]({ type: 'pause' }))
    act(() => vi.advanceTimersByTime(10_000))

    // Assert
    expect(result.current[0]).toMatchObject({ shown: 0, status: 'paused' })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shows everything at once under reduced motion, even if turned on part way', () => {
    // Arrange
    const { result, rerender } = renderHook(
      ({ reduced }) => useReplay(MESSAGES, reduced),
      { initialProps: { reduced: false } },
    )
    act(() => result.current[1]({ type: 'play' }))

    // Act
    rerender({ reduced: true })

    // Assert
    expect(result.current[0]).toMatchObject({ shown: 2, status: 'done' })
  })
})
