import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useVaults } from '../hooks/useVaults'
import type { VaultListItem } from '../types/vaultListItem'

const VAULTS = [{ slug: 'vault-11' }] as VaultListItem[]

describe('useVaults', () => {
  it('is loading at first, then ready with the vaults', async () => {
    // Arrange
    const load = vi.fn(async () => VAULTS)

    // Act
    const { result } = renderHook(() => useVaults(load))
    const first = result.current

    // Assert
    expect(first).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'ready', vaults: VAULTS }),
    )
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('gives the error message when loading fails', async () => {
    // Arrange
    const load = vi.fn(async (): Promise<VaultListItem[]> => {
      throw new Error(
        'Could not load the vaults right now. Please try again soon.',
      )
    })

    // Act
    const { result } = renderHook(() => useVaults(load))

    // Assert
    await waitFor(() =>
      expect(result.current).toEqual({
        status: 'error',
        message: 'Could not load the vaults right now. Please try again soon.',
      }),
    )
  })
})
