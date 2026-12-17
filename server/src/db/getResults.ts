import type { Knex } from 'knex'
import { BOT_KEYS } from '../data/models'
import type { BotKey } from '../types/models'
import type { ResultSlide } from '../types/resultSlide'
import { getShownDebates } from './getShownDebates'

// The home page slideshow: one slide per vault, the featured debate's first and the rest
// in the order getShownDebates gives (vaults, then experiments, each by number), each with every bot's closing verdict in the usual bot order. A
// bot that gave no verdict, or did not reply, has null. Empty until something is published.
export async function getResults(
  db: Knex,
  showDrafts = false,
): Promise<ResultSlide[]> {
  const shown = await getShownDebates(db, showDrafts)
  if (shown.length === 0) {
    return []
  }

  const rows: { debate_id: number; bot_key: BotKey; verdict: string | null }[] =
    await db('participants')
      .leftJoin('messages', function joinClosing() {
        this.on('messages.participant_id', '=', 'participants.id').andOn(
          'messages.round',
          '=',
          db.raw('?', [3]),
        )
      })
      .whereIn(
        'participants.debate_id',
        shown.map((debate) => debate.debateId),
      )
      .select(
        'participants.debate_id',
        'participants.bot_key',
        'messages.verdict',
      )

  const slides = shown.map((debate) => ({
    debateId: debate.debateId,
    featured: debate.featured,
    vault: {
      kind: debate.vault.kind,
      number: debate.vault.number,
      slug: debate.vault.slug,
      title: debate.vault.title,
    },
    verdicts: BOT_KEYS.filter((bot) =>
      rows.some(
        (row) => row.debate_id === debate.debateId && row.bot_key === bot,
      ),
    ).map((bot) => ({
      bot,
      verdict:
        rows.find(
          (row) => row.debate_id === debate.debateId && row.bot_key === bot,
        )?.verdict ?? null,
    })),
  }))
  return slides.sort((a, b) => Number(b.featured) - Number(a.featured))
}
