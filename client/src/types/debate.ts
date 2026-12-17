// The shapes the API sends for a debate, as the site sees them. They match the server's
// types/debateView.ts and types/debatePrompts.ts.

import type { DebateHighlight } from './debateHighlight'
import type { VaultKind } from './vaultKind'

export type BotKey = 'claude' | 'gpt' | 'gemini' | 'grok'
export type RoundKind = 'opening' | 'rebuttal' | 'closing'

// One bot's totals for a debate, for its stats panel.
export interface BotStats {
  wordsUsed: number
  inputTokens: number
  outputTokens: number // visible reply text only
  reasoningTokens: number | null // hidden thinking, or null if never reported
  costUsd: number // everything this bot cost, retries and failed calls included
  averageLatencyMs: number
  noReplies: number
}

// One bot in a debate: who it is, exactly what ran it, and its totals.
export interface Participant {
  bot: BotKey
  provider: 'anthropic' | 'openai' | 'google' | 'xai'
  modelId: string
  settingsSent: Record<string, unknown>
  prices: {
    inputPerMillion: number
    outputPerMillion: number
    checkedOn: string
  } | null
  stats: BotStats
}

// One turn of the debate as the chat shows it.
export interface Message {
  turn: number
  round: number
  bot: BotKey
  modelId: string
  kind: RoundKind | 'no_reply'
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
  finishReason: string // stop, length, refused or error
}

// A whole debate, as GET /api/debates/:id sends it.
export interface Debate {
  debate: {
    id: number
    status: 'draft' | 'published'
    promptVersion: string
    setName: 'flagship' | 'dev'
    rounds: number
    turnWordCap: number
    debateWordBudget: number
    startedAt: string
    finishedAt: string | null
    publishedAt: string | null
    inputTokens: number
    outputTokens: number
    costUsd: number
  }
  vault: {
    kind: VaultKind
    number: number
    slug: string
    title: string
    brief: string
  }
  participants: Participant[]
  messages: Message[]
  highlights: DebateHighlight[] // our summary of what they argued about; empty if none
}
