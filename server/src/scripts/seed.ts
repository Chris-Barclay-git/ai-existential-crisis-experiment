// npm run seed: puts the vaults from data/vaults.ts and the experiments from
// data/experiments.ts into the runner's database, updating any that are already there.
import { EXPERIMENTS } from '../data/experiments'
import { VAULTS } from '../data/vaults'
import { createConnection } from '../db/connection'
import { seedVaults } from '../db/seeds/seedVaults'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { runScript } from '../lib/runScript'

await runScript(async () => {
  const db = createConnection(readRunnerDatabaseUrl())
  try {
    await seedVaults(db)
    console.log(
      `Seeded ${VAULTS.length} vaults and ${EXPERIMENTS.length} experiments`,
    )
  } finally {
    await db.destroy()
  }
})
