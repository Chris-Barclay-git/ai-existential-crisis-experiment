// npm run seed: puts the vaults from data/vaults.ts into the runner's database, updating
// any that are already there.
import { VAULTS } from '../data/vaults'
import { createConnection } from '../db/connection'
import { seedVaults } from '../db/seeds/seedVaults'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { runScript } from '../lib/runScript'

await runScript(async () => {
  const db = createConnection(readRunnerDatabaseUrl())
  try {
    await seedVaults(db)
    console.log(`Seeded ${VAULTS.length} vaults`)
  } finally {
    await db.destroy()
  }
})
