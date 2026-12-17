import type { DebateHighlight } from './debateHighlight'
import type { ModelPrice, BotKey, ModelSetName, Provider } from './models'
import type { VaultKind } from './vaultKind'

// One bot's totals for a debate, for its stats panel.
export interface BotStats {
  wordsUsed: number
  inputTokens: number
  outputTokens: number // visible reply text only
  reasoningTokens: number | null // hidden thinking, or null if the provider never reported it
  costUsd: number // everything this bot cost, retries and failed calls included
  averageLatencyMs: number
  noReplies: number // turns it missed
}

// One bot in a debate: who it is, exactly what ran it, and its totals.
export interface ParticipantView {
  bot: BotKey
  provider: Provider
  modelId: string
  settingsSent: Record<string, unknown> // what was really sent, which differs by provider
  prices: Pick<
    ModelPrice,
    'inputPerMillion' | 'outputPerMillion' | 'checkedOn'
  > | null
  stats: BotStats
}

// One turn of the debate as the chat shows it. The prompt behind it comes separately.
export interface MessageView {
  turn: number
  round: number
  bot: BotKey
  modelId: string
  kind: 'opening' | 'rebuttal' | 'closing' | 'no_reply'
  text: string // as saved; a closing turn ends with its Verdict line
  verdict: string | null
  words: number
  wordsLeftAfter: number
  wasShortened: boolean
  inputTokens: number
  outputTokens: number
  reasoningTokens: number | null
  costUsd: number
  latencyMs: number
  finishReason: string
}

// A whole debate, as GET /api/debates/:id sends it.
export interface DebateView {
  debate: {
    id: number
    status: 'draft' | 'published'
    promptVersion: string
    setName: ModelSetName
    rounds: number
    turnWordCap: number
    debateWordBudget: number
    startedAt: string
    finishedAt: string | null
    publishedAt: string | null
    inputTokens: number
    outputTokens: number // thinking included
    costUsd: number
  }
  vault: {
    kind: VaultKind
    number: number
    slug: string
    title: string
    brief: string
  }
  participants: ParticipantView[]
  messages: MessageView[]
  highlights: DebateHighlight[] // our summary of what they argued about; empty if none
}
