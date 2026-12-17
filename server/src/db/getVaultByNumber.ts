import type { Knex } from 'knex'
import type { SavedVault } from '../types/savedVault'
import type { VaultKind } from '../types/vaultKind'

// Loads one vault, experiment or question from the database by its kind and number, or null if
// it isn't there. A debate
// runs on the vault as saved, so the brief it records is the one the bots really saw; if
// data/vaults.ts has changed since, `npm run seed` brings the database up to date.
export async function getVaultByNumber(
  db: Knex,
  number: number,
  kind: VaultKind = 'vault',
): Promise<SavedVault | null> {
  const row = await db('vaults')
    .where({ kind, number })
    .first('id', 'kind', 'number', 'slug', 'title', 'teaser', 'brief')
  return row ?? null
}
