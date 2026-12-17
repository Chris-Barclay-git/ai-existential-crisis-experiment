// Turns a time from either database into ISO text, such as "2026-12-18T09:00:00.000Z", so
// the API sends the same thing from both. Postgres gives a Date; SQLite gives milliseconds
// for times the code saved, or "2026-12-18 09:00:00" (in UTC, with no zone mark) for times
// it filled in itself, which JavaScript would otherwise read as local time.
export function toIsoTime(value: Date | string | number | null): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (
    typeof value === 'string' &&
    /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(value)
  ) {
    return new Date(`${value.replace(' ', 'T')}Z`).toISOString()
  }
  return new Date(value).toISOString()
}
