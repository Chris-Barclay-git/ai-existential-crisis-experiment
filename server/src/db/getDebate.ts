import type { Knex } from 'knex'
import { DEBATE_HIGHLIGHTS } from '../data/debateHighlights'
import { BOT_KEYS } from '../data/models'
import { MODEL_PRICES } from '../data/modelPrices'
import { toIsoTime } from '../lib/toIsoTime'
import type {
  DebateView,
  MessageView,
  ParticipantView,
} from '../types/debateView'
import type { DebateHighlight } from '../types/debateHighlight'
import type { BotKey } from '../types/models'
import { visibleStatuses } from './visibleStatuses'

// Reads the settings a participant was sent, saved as JSON text. Anything unreadable
// shows as no settings rather than breaking the page.
function readSettings(text: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(text)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

// Loads one debate for its page: the debate and its vault, each bot with its exact model,
// the settings it was sent, the prices used and its totals, and every message in turn
// order with its tokens, cost and response time, and our summary of what the bots argued
// about, from `highlights` (the hand-written ones by default; tests pass their own).
// Prompts are left out; getPrompts loads them only when a visitor asks. Returns null when
// the debate doesn't exist or the site may not show it (running, or a draft without
// SHOW_DRAFTS), so both look the same.
export async function getDebate(
  db: Knex,
  id: number,
  showDrafts = false,
  highlights: Record<number, DebateHighlight[]> = DEBATE_HIGHLIGHTS,
): Promise<DebateView | null> {
  const debate = await db('debates')
    .join('vaults', 'vaults.id', 'debates.vault_id')
    .where('debates.id', id)
    .whereIn('debates.status', visibleStatuses(showDrafts))
    .first(
      'debates.*',
      'vaults.kind as vault_kind',
      'vaults.number as vault_number',
      'vaults.slug as vault_slug',
      'vaults.title as vault_title',
      'vaults.brief as vault_brief',
    )
  if (!debate) {
    return null
  }

  const participantRows = await db('participants').where({ debate_id: id })
  const messageRows = await db('messages')
    .join('participants', 'participants.id', 'messages.participant_id')
    .where('messages.debate_id', id)
    .orderBy('messages.turn')
    .select('messages.*', 'participants.bot_key', 'participants.model_id')

  const messages: MessageView[] = messageRows.map((row) => ({
    turn: row.turn,
    round: row.round,
    bot: row.bot_key,
    modelId: row.model_id,
    kind: row.kind,
    text: row.text,
    verdict: row.verdict ?? null,
    words: row.words,
    wordsLeftAfter: row.words_left_after,
    wasShortened: Boolean(row.was_shortened),
    inputTokens: row.input_tokens,
    outputTokens: row.output_tokens,
    reasoningTokens: row.reasoning_tokens ?? null,
    costUsd: Number(row.cost_usd),
    latencyMs: row.latency_ms,
    finishReason: row.finish_reason,
  }))

  const participants: ParticipantView[] = BOT_KEYS.flatMap((bot: BotKey) => {
    const row = participantRows.find((p) => p.bot_key === bot)
    if (!row) {
      return []
    }
    const own = messages.filter((m) => m.bot === bot)
    const reported = own.filter((m) => m.reasoningTokens !== null)
    const price = MODEL_PRICES[row.model_id]
    return [
      {
        bot,
        provider: row.provider,
        modelId: row.model_id,
        settingsSent: readSettings(row.settings_sent),
        prices: price
          ? {
              inputPerMillion: price.inputPerMillion,
              outputPerMillion: price.outputPerMillion,
              checkedOn: price.checkedOn,
            }
          : null,
        stats: {
          wordsUsed: own.reduce((sum, m) => sum + m.words, 0),
          inputTokens: own.reduce((sum, m) => sum + m.inputTokens, 0),
          outputTokens: own.reduce((sum, m) => sum + m.outputTokens, 0),
          reasoningTokens:
            reported.length > 0
              ? reported.reduce((sum, m) => sum + (m.reasoningTokens ?? 0), 0)
              : null,
          costUsd: Number(row.estimated_cost_usd),
          averageLatencyMs:
            own.length > 0
              ? Math.round(
                  own.reduce((sum, m) => sum + m.latencyMs, 0) / own.length,
                )
              : 0,
          noReplies: own.filter((m) => m.kind === 'no_reply').length,
        },
      },
    ]
  })

  return {
    debate: {
      id: debate.id,
      status: debate.status,
      promptVersion: debate.prompt_version,
      setName: debate.models_set,
      rounds: debate.rounds,
      turnWordCap: debate.turn_word_cap,
      debateWordBudget: debate.debate_word_budget,
      startedAt: toIsoTime(debate.started_at)!,
      finishedAt: toIsoTime(debate.finished_at),
      publishedAt: toIsoTime(debate.published_at),
      inputTokens: debate.input_tokens,
      outputTokens: debate.output_tokens,
      costUsd: Number(debate.estimated_cost_usd),
    },
    vault: {
      kind: debate.vault_kind,
      number: debate.vault_number,
      slug: debate.vault_slug,
      title: debate.vault_title,
      brief: debate.vault_brief,
    },
    participants,
    messages,
    highlights: highlights[id] ?? [],
  }
}
