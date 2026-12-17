// Reads how long a provider asked us to wait before retrying, in milliseconds, from its
// response headers. Some send "retry-after-ms"; the standard "retry-after" is either a
// number of seconds or a date. Gives null when there is no usable value.
// `now` defaults to the real time. Tests pass in their own.
export function readRetryAfterMs(
  headers: Headers | undefined,
  now: number = Date.now(),
): number | null {
  const milliseconds = Number(headers?.get('retry-after-ms'))
  if (headers?.has('retry-after-ms') && Number.isFinite(milliseconds)) {
    return Math.max(0, milliseconds)
  }

  const value = headers?.get('retry-after')
  if (!value) {
    return null
  }
  const seconds = Number(value)
  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000)
  }
  const date = Date.parse(value)
  return Number.isNaN(date) ? null : Math.max(0, date - now)
}
