import type { Knex } from 'knex'
import type { DebateSummary } from '../types/debateSummary'
import { getDebateSummary } from './getDebateSummary'

// Makes a published debate the one its vault shows on the site, ahead of any newer debate
// of the same vault, and unfeatures every other debate, in one transaction so there is
// never more than one. A draft can't be
// featured, because the site would never show it. Returns the debate as it now stands.
export async function featureDebate(
  db: Knex,
  id: number,
): Promise<DebateSummary> {
  const changed = await db.transaction(async (trx) => {
    const count = await trx('debates')
      .where({ id, status: 'published' })
      .update({ featured: true })
    if (count === 1) {
      await trx('debates')
        .whereNot({ id })
        .where({ featured: true })
        .update({ featured: false })
    }
    return count
  })

  const debate = await getDebateSummary(db, id)
  if (!debate) {
    throw new Error(`There is no debate ${id}.`)
  }
  if (changed === 1) {
    return debate
  }
  throw new Error(
    `Debate ${id} is ${debate.status === 'running' ? 'still running' : 'a draft'}. Only a published debate can be featured: publish it first.`,
  )
}
