import type { Knex } from 'knex'
import type { VaultListItem } from '../types/vaultListItem'
import { getShownDebates } from './getShownDebates'

// The site's vault list: every vault with a debate to show, in number order, each with the
// debate its link opens. Empty until something is published.
export async function getVaults(
  db: Knex,
  showDrafts = false,
): Promise<VaultListItem[]> {
  const shown = await getShownDebates(db, showDrafts)
  return shown.map(({ debateId, vault }) => ({ ...vault, debateId }))
}
