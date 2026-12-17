import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useResults } from '../hooks/useResults'
import type { ResultSlide } from '../types/resultSlide'

const SLIDES = [{ debateId: 1 }] as ResultSlide[]

describe('useResults', () => {
  it('is loading at first, then ready with the slides', async () => {
    // Arrange
    const load = vi.fn(async () => SLIDES)

    // Act
    const { result } = renderHook(() => useResults(load))
    const first = result.current

    // Assert
    expect(first).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'ready', slides: SLIDES }),
    )
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('gives the error message when loading fails', async () => {
    // Arrange
    const load = vi.fn(async (): Promise<ResultSlide[]> => {
      throw new Error(
        'Could not load the results right now. Please try again soon.',
      )
    })

    // Act
    const { result } = renderHook(() => useResults(load))

    // Assert
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'error',
        message: 'Could not load the results right now. Please try again soon.',
      }),
    )
  })
})
