import type { Knex } from 'knex'
import type { DebateSummary } from '../types/debateSummary'
import { getDebateSummary } from './getDebateSummary'

// Makes a finished flagship debate public and records when. The check and the change are
// one update, "publish it if it is a flagship draft", so nothing can slip in between. If
// nothing changed, it reads the debate to say why: a dev debate can never be published,
// a running one must be finished first, and a published one already is. Returns the
// debate as it now stands.
export async function publishDebate(
  db: Knex,
  id: number,
  now: () => Date = () => new Date(),
): Promise<DebateSummary> {
  const changed = await db('debates')
    .where({ id, status: 'draft', models_set: 'flagship' })
    .update({ status: 'published', published_at: now() })

  const debate = await getDebateSummary(db, id)
  if (!debate) {
    throw new Error(`There is no debate ${id}.`)
  }
  if (changed === 1) {
    return debate
  }
  if (debate.setName === 'dev') {
    throw new Error(
      `Debate ${id} used the dev models, and a dev debate can never be published.`,
    )
  }
  if (debate.status === 'running') {
    throw new Error(
      `Debate ${id} is still running. Finish it first: npm run debate -- --resume ${id}`,
    )
  }
  throw new Error(`Debate ${id} is already published.`)
}
