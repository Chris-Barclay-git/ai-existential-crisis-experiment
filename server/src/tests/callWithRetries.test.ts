import { describe, it, expect } from 'vitest'
import { callWithRetries } from '../runner/callWithRetries'
import { ProviderError } from '../runner/ProviderError'

// A call that fails with each error in turn, then succeeds.
function failingThen(errors: Error[]) {
  let calls = 0
  const call = async () => {
    calls += 1
    const error = errors[calls - 1]
    if (error) {
      throw error
    }
    return 'a reply'
  }
  return { call, count: () => calls }
}

// A fake clock: records each wait instead of waiting.
function fakeSleep() {
  const waits: number[] = []
  return { sleep: async (ms: number) => void waits.push(ms), waits }
}

const busy = () => new ProviderError('Busy', 429, true)

describe('callWithRetries', () => {
  it('returns at once when the call works', async () => {
    // Arrange
    const { call, count } = failingThen([])
    const { sleep, waits } = fakeSleep()

    // Act
    const result = await callWithRetries(call, undefined, sleep)

    // Assert
    expect(result).toBe('a reply')
    expect([count(), waits]).toEqual([1, []])
  })

  it('waits 2, 4 and 8 seconds between tries', async () => {
    // Arrange
    const { call, count } = failingThen([busy(), busy(), busy()])
    const { sleep, waits } = fakeSleep()

    // Act
    const result = await callWithRetries(call, undefined, sleep)

    // Assert
    expect(result).toBe('a reply')
    expect(count()).toBe(4)
    expect(waits).toEqual([2000, 4000, 8000])
  })

  it('waits as long as the provider asked, up to a minute', async () => {
    // Arrange
    const { call } = failingThen([
      new ProviderError('Busy', 429, true, 20_000),
      new ProviderError('Busy', 429, true, 600_000),
    ])
    const { sleep, waits } = fakeSleep()

    // Act
    await callWithRetries(call, undefined, sleep)

    // Assert
    expect(waits).toEqual([20_000, 60_000])
  })

  it('gives up after three retries, and reports every failed try', async () => {
    // Arrange
    const { call, count } = failingThen([busy(), busy(), busy(), busy()])
    const { sleep } = fakeSleep()
    const reported: ProviderError[] = []

    // Act
    const result = callWithRetries(
      call,
      async (e) => void reported.push(e),
      sleep,
    )

    // Assert
    await expect(result).rejects.toThrow('Busy')
    expect(count()).toBe(4)
    expect(reported).toHaveLength(4)
  })

  it('does not retry a failure that cannot pass', async () => {
    // Arrange
    const { call, count } = failingThen([
      new ProviderError('Bad request', 400, false),
    ])
    const { sleep, waits } = fakeSleep()

    // Act
    const result = callWithRetries(call, undefined, sleep)

    // Assert
    await expect(result).rejects.toThrow('Bad request')
    expect([count(), waits]).toEqual([1, []])
  })

  it('lets a bug in our own code through untouched', async () => {
    // Arrange
    const { call, count } = failingThen([new TypeError('oops')])
    const { sleep } = fakeSleep()

    // Act
    const result = callWithRetries(call, undefined, sleep)

    // Assert
    await expect(result).rejects.toBeInstanceOf(TypeError)
    expect(count()).toBe(1)
  })
})
