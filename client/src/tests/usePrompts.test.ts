import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { usePrompts } from '../hooks/usePrompts'
import type { DebatePrompts } from '../types/debatePrompts'

const PROMPTS: DebatePrompts = { systemPrompt: 'The rules.', turns: [] }

describe('usePrompts', () => {
  it('asks for nothing until the prompts are wanted', () => {
    // Arrange
    const load = vi.fn(async () => PROMPTS)

    // Act
    renderHook(() => usePrompts(1, false, load))

    // Assert
    expect(load).not.toHaveBeenCalled()
  })

  it('loads them once wanted, then is ready with them', async () => {
    // Arrange
    const load = vi.fn(async () => PROMPTS)
    const { result, rerender } = renderHook(
      ({ isWanted }) => usePrompts(1, isWanted, load),
      { initialProps: { isWanted: false } },
    )

    // Act
    rerender({ isWanted: true })
    const first = result.current

    // Assert
    expect(first).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'ready', prompts: PROMPTS }),
    )
    expect(load).toHaveBeenCalledWith(1)
  })

  it('keeps them when closed and opened again, without asking twice', async () => {
    // Arrange
    const load = vi.fn(async () => PROMPTS)
    const { result, rerender } = renderHook(
      ({ isWanted }) => usePrompts(1, isWanted, load),
      { initialProps: { isWanted: true } },
    )
    await waitFor(() => expect(result.current.status).toBe('ready'))

    // Act
    rerender({ isWanted: false })
    rerender({ isWanted: true })

    // Assert
    expect(result.current).toEqual({ status: 'ready', prompts: PROMPTS })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('gives the error message, and tries again when opened again', async () => {
    // Arrange
    const load = vi
      .fn<(debateId: number) => Promise<DebatePrompts>>()
      .mockRejectedValueOnce(new Error('Could not load.'))
      .mockResolvedValueOnce(PROMPTS)
    const { result, rerender } = renderHook(
      ({ isWanted }) => usePrompts(1, isWanted, load),
      { initialProps: { isWanted: true } },
    )
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'error',
        message: 'Could not load.',
      }),
    )

    // Act
    rerender({ isWanted: false })
    rerender({ isWanted: true })

    // Assert
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'ready', prompts: PROMPTS }),
    )
    expect(load).toHaveBeenCalledTimes(2)
  })
})
