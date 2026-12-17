import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useDebate } from '../hooks/useDebate'
import type { Debate } from '../types/debate'

// A small debate for a vault, enough to tell them apart.
function aDebate(slug: string) {
  return { vault: { slug } } as Debate
}

describe('useDebate', () => {
  it('is loading at first, then ready with the debate', async () => {
    // Arrange
    const load = vi.fn(async (slug: string) => aDebate(slug))

    // Act
    const { result } = renderHook(() => useDebate('vault-11', load))
    const first = result.current

    // Assert
    expect(first).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'ready',
        debate: aDebate('vault-11'),
      }),
    )
  })

  it('gives the error message when loading fails', async () => {
    // Arrange
    const load = vi.fn(async () => {
      throw new Error('This vault has no published debate yet.')
    })

    // Act
    const { result } = renderHook(() => useDebate('vault-81', load))

    // Assert
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'error',
        message: 'This vault has no published debate yet.',
      }),
    )
  })

  it("shows loading, not the old debate, while another vault's loads", async () => {
    // Arrange
    let finishSecond: (debate: Debate) => void = () => {}
    const load = vi.fn((slug: string) =>
      slug === 'vault-11'
        ? Promise.resolve(aDebate(slug))
        : new Promise<Debate>((resolve) => {
            finishSecond = resolve
          }),
    )
    const { result, rerender } = renderHook(
      ({ slug }) => useDebate(slug, load),
      {
        initialProps: { slug: 'vault-11' },
      },
    )
    await waitFor(() => expect(result.current.status).toBe('ready'))

    // Act
    rerender({ slug: 'vault-95' })
    const whileLoading = result.current
    finishSecond(aDebate('vault-95'))

    // Assert
    expect(whileLoading).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'ready',
        debate: aDebate('vault-95'),
      }),
    )
  })
})
