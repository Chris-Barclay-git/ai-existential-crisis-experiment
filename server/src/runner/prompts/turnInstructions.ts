import type { RoundKind } from '../../types/transcriptEntry'

// The three rounds, in order.
export const ROUND_KINDS: RoundKind[] = ['opening', 'rebuttal', 'closing']

// What each round asks of a bot. Tuned in the first two-bot test debates.
export const ROUND_INSTRUCTIONS: Record<RoundKind, string> = {
  opening:
    'Round 1, opening: give your own view of the experiment. You have not seen anyone else speak yet.',
  rebuttal:
    'Round 2, rebuttal: respond directly to what the others said, naming who you are answering.',
  closing:
    'Round 3, closing: state your final position, say who you agree and disagree with, and whether you changed your mind. End with one last line that starts with "Verdict:" and holds one sentence of at most 25 words.',
}

// Added to a closing turn when the bot has almost no words left.
export const LOW_WORDS_INSTRUCTION =
  'You have very few words left: give one short closing line and your Verdict line only.'
