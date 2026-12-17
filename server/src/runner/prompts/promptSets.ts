import type { PromptSet } from '../../types/promptSet'
import type { VaultKind } from '../../types/vaultKind'
import {
  QUESTION_PROMPT_VERSION,
  QUESTION_ROUND_INSTRUCTIONS,
  QUESTION_SYSTEM_PROMPT,
} from './questionPrompts'
import { PROMPT_VERSION, SYSTEM_PROMPT } from './system'
import { ROUND_INSTRUCTIONS } from './turnInstructions'

// The experiment prompts, used for the vaults and the experimental scenarios alike.
const EXPERIMENT_PROMPTS: PromptSet = {
  version: PROMPT_VERSION,
  systemPrompt: SYSTEM_PROMPT,
  roundInstructions: ROUND_INSTRUCTIONS,
  briefLabel: 'The experiment',
}

// Which prompts each kind of debate uses. Vaults and experiments share one set, so every
// debate about a scenario stays comparable; open questions have their own.
export const PROMPT_SETS: Record<VaultKind, PromptSet> = {
  vault: EXPERIMENT_PROMPTS,
  experiment: EXPERIMENT_PROMPTS,
  question: {
    version: QUESTION_PROMPT_VERSION,
    systemPrompt: QUESTION_SYSTEM_PROMPT,
    roundInstructions: QUESTION_ROUND_INSTRUCTIONS,
    briefLabel: 'The question',
  },
}
