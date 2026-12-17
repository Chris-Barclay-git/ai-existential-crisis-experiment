import type { Knex } from 'knex'
import type { DebateSummary } from '../types/debateSummary'

// Reads what the publishing commands need to know about a debate: its vault, status,
// model set, featured flag and prompt version. Returns null when there is no such debate.
// SQLite keeps booleans as 0 or 1, so featured is turned into a true boolean.
export async function getDebateSummary(
  db: Knex,
  id: number,
): Promise<DebateSummary | null> {
  const row = await db('debates')
    .join('vaults', 'vaults.id', 'debates.vault_id')
    .where('debates.id', id)
    .first(
      'debates.id',
      'vaults.kind',
      'vaults.number',
      'debates.status',
      'debates.models_set',
      'debates.featured',
      'debates.prompt_version',
    )
  if (!row) {
    return null
  }
  return {
    id: row.id,
    vaultKind: row.kind,
    vaultNumber: row.number,
    status: row.status,
    setName: row.models_set,
    featured: Boolean(row.featured),
    promptVersion: row.prompt_version,
  }
}
