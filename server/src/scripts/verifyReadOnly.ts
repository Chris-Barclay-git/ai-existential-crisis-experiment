// npm run verify:readonly: checks that the site's database role (DATABASE_URL) can read
// every table and can't change anything, before it goes to Vercel. Every write it tries
// touches no rows and is rolled back, so it changes nothing even on a role that could
// write. Exits with an error if the role isn't read-only. Calls no AI.
import { checkReadOnlyAccess } from '../db/checkReadOnlyAccess'
import { createConnection } from '../db/connection'
import { readSiteDatabaseUrl } from '../lib/readSiteDatabaseUrl'
import { runScript } from '../lib/runScript'
import { formatAccessReport } from '../runner/formatAccessReport'

await runScript(async () => {
  const url = readSiteDatabaseUrl()
  const db = createConnection(url)
  try {
    const report = await checkReadOnlyAccess(db)
    console.log(formatAccessReport(report, new URL(url).username))
    if (!report.readOnly) {
      throw new Error('The site database role is not read-only.')
    }
  } finally {
    await db.destroy()
  }
})
