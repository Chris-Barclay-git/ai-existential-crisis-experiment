import { ProviderError } from './ProviderError'

// How many times a failed call is tried again, and the longest any one wait may be.
const MAX_RETRIES = 3
const FIRST_WAIT_MS = 2000
const LONGEST_WAIT_MS = 60_000

// Waits for real. Tests pass in a fake that only records the waits.
function realSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Calls an AI provider, and when the call fails in a way that may pass (a rate limit, a
// server error, a timeout) waits and tries again, up to three more times: 2, 4 and 8
// seconds, or however long the provider asked. `onFailure` hears about every failed attempt,
// so each one is logged. Failures that won't pass, such as a bad request, aren't retried.
export async function callWithRetries<T>(
  call: () => Promise<T>,
  onFailure: (error: ProviderError) => Promise<void> = async () => {},
  sleep: (ms: number) => Promise<void> = realSleep,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call()
    } catch (error) {
      if (!(error instanceof ProviderError)) {
        throw error
      }
      await onFailure(error)
      if (!error.retryable || attempt >= MAX_RETRIES) {
        throw error
      }
      const wait = error.retryAfterMs ?? FIRST_WAIT_MS * 2 ** attempt
      await sleep(Math.min(wait, LONGEST_WAIT_MS))
    }
  }
}
