import { describe, it, expect } from 'vitest'
import { ProviderError } from '../runner/ProviderError'

describe('ProviderError', () => {
  it('keeps the status, whether to retry and the wait', () => {
    // Arrange
    const message = 'Anthropic 429: rate limited'

    // Act
    const error = new ProviderError(message, 429, true, 12_000)

    // Assert
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('ProviderError')
    expect(error.message).toBe(message)
    expect([error.status, error.retryable, error.retryAfterMs]).toEqual([
      429,
      true,
      12_000,
    ])
  })

  it('has no wait unless one is given', () => {
    // Arrange
    const message = 'Anthropic 400: bad request'

    // Act
    const error = new ProviderError(message, 400, false)

    // Assert
    expect(error.retryAfterMs).toBeNull()
  })
})
