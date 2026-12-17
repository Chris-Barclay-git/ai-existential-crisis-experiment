import { describe, it, expect } from 'vitest'
import { formatAccessReport } from '../runner/formatAccessReport'
import type { AccessReport } from '../types/accessReport'

describe('formatAccessReport', () => {
  it('says a role is safe for Vercel when it reads everything and writes nothing', () => {
    // Arrange
    const report: AccessReport = {
      tables: [{ table: 'vaults', canRead: true, writesAllowed: [] }],
      canCreateTable: false,
      readOnly: true,
    }

    // Act
    const text = formatAccessReport(report, 'site_reader')

    // Assert
    expect(text).toContain('vaults        reads, writes refused')
    expect(text).toContain('new tables    creating refused')
    expect(text).toContain('site_reader is read-only')
  })

  it('names every write that went through, and says not to use the role', () => {
    // Arrange
    const report: AccessReport = {
      tables: [
        {
          table: 'debates',
          canRead: true,
          writesAllowed: ['update', 'delete'],
        },
      ],
      canCreateTable: true,
      readOnly: false,
    }

    // Act
    const text = formatAccessReport(report, 'neondb_owner')

    // Assert
    expect(text).toContain(
      'debates       reads, WRITES ALLOWED: update, delete',
    )
    expect(text).toContain('CAN CREATE TABLES')
    expect(text).toContain(
      "neondb_owner is NOT read-only. Don't give it to Vercel",
    )
  })
})
