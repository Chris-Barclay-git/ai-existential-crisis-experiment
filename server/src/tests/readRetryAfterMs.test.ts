import { describe, it, expect } from 'vitest'
import { readRetryAfterMs } from '../runner/readRetryAfterMs'

describe('readRetryAfterMs', () => {
  it('reads retry-after as a number of seconds', () => {
    // Arrange
    const headers = new Headers({ 'retry-after': '12' })

    // Act
    const wait = readRetryAfterMs(headers)

    // Assert
    expect(wait).toBe(12_000)
  })

  it('prefers retry-after-ms when the provider sends it', () => {
    // Arrange
    const headers = new Headers({
      'retry-after-ms': '1500',
      'retry-after': '2',
    })

    // Act
    const wait = readRetryAfterMs(headers)

    // Assert
    expect(wait).toBe(1500)
  })

  it('reads retry-after as a date', () => {
    // Arrange
    const now = Date.parse('2026-12-17T01:00:00Z')
    const headers = new Headers({
      'retry-after': 'Thu, 17 Dec 2026 01:00:30 GMT',
    })

    // Act
    const wait = readRetryAfterMs(headers, now)

    // Assert
    expect(wait).toBe(30_000)
  })

  it('never gives a negative wait for a date already past', () => {
    // Arrange
    const now = Date.parse('2026-12-17T02:00:00Z')
    const headers = new Headers({
      'retry-after': 'Thu, 17 Dec 2026 01:00:00 GMT',
    })

    // Act
    const wait = readRetryAfterMs(headers, now)

    // Assert
    expect(wait).toBe(0)
  })

  it('gives null when there is no header or it makes no sense', () => {
    // Arrange
    const cases = [
      undefined,
      new Headers(),
      new Headers({ 'retry-after': 'soon' }),
    ]

    // Act
    const waits = cases.map((headers) => readRetryAfterMs(headers))

    // Assert
    expect(waits).toEqual([null, null, null])
  })
})
