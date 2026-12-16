import type { Knex } from 'knex'
import { VAULTS } from '../../data/vaults'
import type { VaultContent } from '../../types/vault'

// Puts the vaults from data/vaults.ts into the database. A vault that's already there
// (matched by its number) is updated instead of added again, so this is safe to run
// after every change to a brief.
export async function seedVaults(db: Knex, vaults: VaultContent[] = VAULTS) {
  await db('vaults')
    .insert(vaults)
    .onConflict('number')
    .merge(['slug', 'title', 'teaser', 'brief'])
}
