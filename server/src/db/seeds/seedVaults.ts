import type { Knex } from 'knex'
import { EXPERIMENTS } from '../../data/experiments'
import { QUESTIONS } from '../../data/questions'
import { VAULTS } from '../../data/vaults'
import type { VaultContent } from '../../types/vault'

// Makes the vaults, experiments and questions in the database match data/vaults.ts,
// data/experiments.ts and data/questions.ts. One that's already there (matched by its
// slug, which is unique across every kind) is updated instead of added again, and one no longer in the lists is
// removed, but only if it has no debates, so a debate never loses its subject. Safe to run
// after every change to the lists or a brief.
export async function seedVaults(
  db: Knex,
  vaults: VaultContent[] = [...VAULTS, ...EXPERIMENTS, ...QUESTIONS],
) {
  await db.transaction(async (trx) => {
    await trx('vaults')
      .insert(vaults)
      .onConflict('slug')
      .merge(['kind', 'number', 'title', 'teaser', 'brief'])

    await trx('vaults')
      .whereNotIn(
        'slug',
        vaults.map((vault) => vault.slug),
      )
      .whereNotExists(
        trx('debates').select('id').whereRaw('debates.vault_id = vaults.id'),
      )
      .delete()
  })
}
