import type { RoundKind } from '../../types/transcriptEntry'

// The three rounds, in order.
export const ROUND_KINDS: RoundKind[] = ['opening', 'rebuttal', 'closing']

// What each round asks of a bot. `buildTurnPrompt` puts a heading in front of each, such as
// "Round 2, rebuttal, in at most 100 words:", so the turn's word limit comes first.
// Tuned in the first two-bot test debates, then after the first four-bot debate.
export const ROUND_INSTRUCTIONS: Record<RoundKind, string> = {
  opening:
    'Give your own view of the experiment. You have not seen anyone else speak yet.',
  rebuttal:
    'Respond directly to what the others said, naming who you are answering.',
  closing:
    'State your final position, say who you agree and disagree with, and whether you changed your mind. End with one last line that starts with "Verdict:" and holds one sentence of at most 25 words. Your Verdict must match the position you just argued.',
}

// Added to a closing turn when the bot has almost no words left.
export const LOW_WORDS_INSTRUCTION =
  'You have very few words left: give one short closing line and your Verdict line only.'
