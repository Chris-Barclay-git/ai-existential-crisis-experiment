import { afterEach, describe, it, expect, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

// A pretend matchMedia whose answer a test can change, telling listeners as a browser would.
function fakeMatchMedia(matches: boolean) {
  const listeners: (() => void)[] = []
  const media = {
    matches,
    addEventListener: (_type: string, listener: () => void) =>
      listeners.push(listener),
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal('matchMedia', () => media)
  return {
    change(next: boolean) {
      media.matches = next
      listeners.forEach((listener) => listener())
    },
  }
}

describe('usePrefersReducedMotion', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('says yes when the system asks for less motion', () => {
    // Arrange
    fakeMatchMedia(true)

    // Act
    const { result } = renderHook(() => usePrefersReducedMotion())

    // Assert
    expect(result.current).toBe(true)
  })

  it('keeps up when the visitor changes the setting', () => {
    // Arrange
    const media = fakeMatchMedia(false)
    const { result } = renderHook(() => usePrefersReducedMotion())

    // Act
    act(() => media.change(true))

    // Assert
    expect(result.current).toBe(true)
  })

  it('says no in a browser without matchMedia', () => {
    // Arrange
    vi.stubGlobal('matchMedia', undefined)

    // Act
    const { result } = renderHook(() => usePrefersReducedMotion())

    // Assert
    expect(result.current).toBe(false)
  })
})
