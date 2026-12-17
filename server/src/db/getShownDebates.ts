import type { Knex } from 'knex'
import type { ShownDebate } from '../types/shownDebate'
import type { VaultKind } from '../types/vaultKind'
import { visibleStatuses } from './visibleStatuses'

// The vaults come first wherever the site lists them, then the experiments, then the
// open questions.
const KIND_ORDER: VaultKind[] = ['vault', 'experiment', 'question']

// One debate a vault could show, as read from the database.
interface CandidateRow {
  id: number
  featured: boolean | number
  shown_at: string | Date | null
  kind: VaultKind
  number: number
  slug: string
  title: string
  teaser: string
}

// Picks the one debate each vault shows on the site, so the vault list and the debate
// page always agree: the vault's featured debate if it has one, or else its
// newest published one. Running debates are never shown. With showDrafts (SHOW_DRAFTS=true
// on Chris's computer only) drafts count too, dev ones included, dated by when they
// finished. Vaults with nothing to show are left out. Sorted with the vaults first, then
// the experiments, then the questions, each in number order.
export async function getShownDebates(
  db: Knex,
  showDrafts = false,
): Promise<ShownDebate[]> {
  const rows: CandidateRow[] = await db('debates')
    .join('vaults', 'vaults.id', 'debates.vault_id')
    .whereIn('debates.status', visibleStatuses(showDrafts))
    .select(
      'debates.id',
      'debates.featured',
      db.raw('coalesce(debates.published_at, debates.finished_at) as shown_at'),
      'vaults.kind',
      'vaults.number',
      'vaults.slug',
      'vaults.title',
      'vaults.teaser',
    )

  const best = new Map<string, CandidateRow>()
  for (const row of rows) {
    const current = best.get(row.slug)
    if (!current || ranksAbove(row, current)) {
      best.set(row.slug, row)
    }
  }

  return [...best.values()]
    .sort(
      (a, b) =>
        KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
        a.number - b.number,
    )
    .map((row) => ({
      debateId: row.id,
      featured: Boolean(row.featured),
      vault: {
        kind: row.kind,
        number: row.number,
        slug: row.slug,
        title: row.title,
        teaser: row.teaser,
      },
    }))
}

// Whether one candidate beats another for its vault: featured first, then the newest,
// then the higher id, so the choice is always the same.
function ranksAbove(a: CandidateRow, b: CandidateRow): boolean {
  if (Boolean(a.featured) !== Boolean(b.featured)) {
    return Boolean(a.featured)
  }
  const aTime = a.shown_at ? new Date(a.shown_at).getTime() : 0
  const bTime = b.shown_at ? new Date(b.shown_at).getTime() : 0
  if (aTime !== bTime) {
    return aTime > bTime
  }
  return a.id > b.id
}
