import type { Knex } from 'knex'
import type { SavedVault } from '../types/savedVault'

// Loads one vault from the database by its number, or null if it isn't there. A debate
// runs on the vault as saved, so the brief it records is the one the bots really saw; if
// data/vaults.ts has changed since, `npm run seed` brings the database up to date.
export async function getVaultByNumber(
  db: Knex,
  number: number,
): Promise<SavedVault | null> {
  const row = await db('vaults')
    .where({ number })
    .first('id', 'number', 'slug', 'title', 'teaser', 'brief')
  return row ?? null
}
