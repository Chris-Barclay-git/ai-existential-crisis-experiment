import type { Knex } from 'knex'
import type { DebateSummary } from '../types/debateSummary'
import { getDebateSummary } from './getDebateSummary'

// Takes a published debate down: back to a draft, with no publish date and no longer
// featured, since only published debates can be featured. One update does the check and
// the change together. Refuses anything that isn't published. Returns the debate as it
// now stands.
export async function unpublishDebate(
  db: Knex,
  id: number,
): Promise<DebateSummary> {
  const changed = await db('debates')
    .where({ id, status: 'published' })
    .update({ status: 'draft', published_at: null, featured: false })

  const debate = await getDebateSummary(db, id)
  if (!debate) {
    throw new Error(`There is no debate ${id}.`)
  }
  if (changed === 1) {
    return debate
  }
  throw new Error(
    debate.status === 'running'
      ? `Debate ${id} is still running, so it is not published.`
      : `Debate ${id} is already a draft, so it is not published.`,
  )
}
