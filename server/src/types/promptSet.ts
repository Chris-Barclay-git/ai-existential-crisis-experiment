import type { RoundKind } from './transcriptEntry'

// One set of debate prompts: its version, the rules every bot gets, what each round asks,
// and the label the brief is shown under in each turn's prompt.
export interface PromptSet {
  version: string
  systemPrompt: string
  roundInstructions: Record<RoundKind, string>
  briefLabel: string
}
