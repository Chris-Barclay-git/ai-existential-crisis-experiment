import type { Knex } from 'knex'
import { VAULTS } from '../../data/vaults'
import type { VaultContent } from '../../types/vault'

// Makes the vaults in the database match data/vaults.ts. A vault that's already there
// (matched by its number) is updated instead of added again, and a vault no longer in the
// list is removed, but only if it has no debates, so a debate never loses its vault.
// Safe to run after every change to the list or a brief.
export async function seedVaults(db: Knex, vaults: VaultContent[] = VAULTS) {
  await db.transaction(async (trx) => {
    await trx('vaults')
      .insert(vaults)
      .onConflict('number')
      .merge(['slug', 'title', 'teaser', 'brief'])

    await trx('vaults')
      .whereNotIn(
        'number',
        vaults.map((vault) => vault.number),
      )
      .whereNotExists(
        trx('debates').select('id').whereRaw('debates.vault_id = vaults.id'),
      )
      .delete()
  })
}
