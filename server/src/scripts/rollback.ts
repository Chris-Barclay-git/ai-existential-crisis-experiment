// npm run migrate:rollback: undoes the last batch of migrations on the runner's database.
import { createConnection } from '../db/connection'
import { migrationSource } from '../db/migrationSource'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { runScript } from '../lib/runScript'

await runScript(async () => {
  const db = createConnection(readRunnerDatabaseUrl())
  try {
    const [batch, names] = await db.migrate.rollback({ migrationSource })
    console.log(
      names.length === 0
        ? 'Nothing to roll back'
        : `Rolled back batch ${batch}: ${names.join(', ')}`,
    )
  } finally {
    await db.destroy()
  }
})
