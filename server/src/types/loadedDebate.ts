import type { BotKey, ModelSetName, Provider } from './models'
import type { TranscriptEntry } from './transcriptEntry'
import type { VaultKind } from './vaultKind'

// One bot taking part in a debate, with the model it uses.
export interface DebateParticipant {
  id: number
  bot: BotKey
  provider: Provider
  modelId: string
}

// One saved turn, as the orchestrator needs it.
export interface SavedTurn extends TranscriptEntry {
  turn: number
  words: number
}

// A debate as saved so far: everything the orchestrator needs to run, or resume, it.
export interface LoadedDebate {
  id: number
  status: 'running' | 'draft' | 'published'
  setName: ModelSetName
  vaultKind: VaultKind
  vaultNumber: number
  brief: string
  systemPrompt: string
  promptVersion: string
  participants: DebateParticipant[] // in the bots' standard order
  turns: SavedTurn[] // in turn order
}
