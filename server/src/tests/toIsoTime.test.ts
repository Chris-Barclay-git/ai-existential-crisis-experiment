import { describe, it, expect } from 'vitest'
import { toIsoTime } from '../lib/toIsoTime'

describe('toIsoTime', () => {
  it('gives the same ISO text for a Date, milliseconds and ISO text', () => {
    // Arrange
    const iso = '2026-12-18T09:00:00.000Z'
    const values = [new Date(iso), Date.parse(iso), iso]

    // Act
    const times = values.map(toIsoTime)

    // Assert
    expect(times).toEqual([iso, iso, iso])
  })

  it("reads SQLite's own time text as UTC, not local time", () => {
    // Arrange
    const sqliteTime = '2026-12-18 09:00:00'

    // Act
    const time = toIsoTime(sqliteTime)

    // Assert
    expect(time).toBe('2026-12-18T09:00:00.000Z')
  })

  it('keeps an empty time empty', () => {
    // Arrange
    const value = null

    // Act
    const time = toIsoTime(value)

    // Assert
    expect(time).toBeNull()
  })
})
