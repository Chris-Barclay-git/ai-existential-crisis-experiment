// npm run migrate: runs every migration the runner's database hasn't run yet.
import { createConnection } from '../db/connection'
import { migrationSource } from '../db/migrationSource'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { runScript } from '../lib/runScript'

await runScript(async () => {
  const db = createConnection(readRunnerDatabaseUrl())
  try {
    const [batch, names] = await db.migrate.latest({ migrationSource })
    console.log(
      names.length === 0
        ? 'Already up to date'
        : `Ran batch ${batch}: ${names.join(', ')}`,
    )
  } finally {
    await db.destroy()
  }
})
