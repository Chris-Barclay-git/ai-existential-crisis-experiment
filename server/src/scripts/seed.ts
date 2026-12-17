// npm run seed: puts the vaults from data/vaults.ts, the experiments from
// data/experiments.ts and the questions from data/questions.ts into the runner's
// database, updating any that are already there.
import { EXPERIMENTS } from '../data/experiments'
import { QUESTIONS } from '../data/questions'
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
      `Seeded ${VAULTS.length} vaults, ${EXPERIMENTS.length} experiments and ${QUESTIONS.length} question${QUESTIONS.length === 1 ? '' : 's'}`,
    )
  } finally {
    await db.destroy()
  }
})
