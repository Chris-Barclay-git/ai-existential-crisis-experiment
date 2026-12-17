// A failed call to an AI provider, in the same form whichever company it came from, so the
// runner's retry logic never has to know about each SDK's own error types.
export class ProviderError extends Error {
  // The HTTP status, or null when no answer came back (a timeout or a lost connection).
  readonly status: number | null
  // True when trying again later could work: rate limits, overloads, server errors,
  // timeouts. False for mistakes in the request, bad keys or an empty credit balance.
  readonly retryable: boolean
  // How long the provider asked us to wait before trying again, if it said.
  readonly retryAfterMs: number | null

  constructor(
    message: string,
    status: number | null,
    retryable: boolean,
    retryAfterMs: number | null = null,
  ) {
    super(message)
    this.name = 'ProviderError'
    this.status = status
    this.retryable = retryable
    this.retryAfterMs = retryAfterMs
  }
}
