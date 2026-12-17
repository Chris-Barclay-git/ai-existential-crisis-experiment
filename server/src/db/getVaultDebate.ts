import type { Knex } from 'knex'
import type { DebateView } from '../types/debateView'
import { getDebate } from './getDebate'
import { getShownDebates } from './getShownDebates'

// Loads the debate a vault's page shows, by the vault's slug, such as "vault-11". It is
// picked by the same rule as the vault list and the slideshow, so the three always agree.
// Returns null for an unknown vault, or one with no debate to show.
export async function getVaultDebate(
  db: Knex,
  slug: string,
  showDrafts = false,
): Promise<DebateView | null> {
  const shown = await getShownDebates(db, showDrafts)
  const match = shown.find((debate) => debate.vault.slug === slug)
  return match ? getDebate(db, match.debateId, showDrafts) : null
}
