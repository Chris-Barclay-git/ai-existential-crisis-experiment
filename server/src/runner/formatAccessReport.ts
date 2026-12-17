import type { AccessReport } from '../types/accessReport'

// Prints the read-only check as one line per table and a verdict, so it is plain at a
// glance whether the site's database role is safe to give to Vercel.
export function formatAccessReport(report: AccessReport, user: string): string {
  const lines = report.tables.map((t) => {
    const read = t.canRead ? 'reads' : 'CANNOT READ'
    const write =
      t.writesAllowed.length === 0
        ? 'writes refused'
        : `WRITES ALLOWED: ${t.writesAllowed.join(', ')}`
    return `${t.table.padEnd(13)} ${read}, ${write}`
  })
  lines.push(
    `${'new tables'.padEnd(13)} ${report.canCreateTable ? 'CAN CREATE TABLES' : 'creating refused'}`,
  )
  lines.push(
    report.readOnly
      ? `\n${user} is read-only: it can read every table and change nothing. Safe for Vercel.`
      : `\n${user} is NOT read-only. Don't give it to Vercel: check the role script ran, and that DATABASE_URL uses site_reader.`,
  )
  return [`Checking what ${user} may do, with DATABASE_URL:`, ...lines].join(
    '\n',
  )
}
