import type { RoundKind } from '../../types/transcriptEntry'

// The version of the open-question prompts. It starts with "q" so a question debate's
// prompts are never mistaken for the experiment prompts' numbered versions, and it goes up
// whenever these words change.
export const QUESTION_PROMPT_VERSION = 'q1'

// The rules for an open question, word for word the same for every bot. They follow the
// experiment rules (system.ts) wherever they can, and differ only where a question isn't an
// experiment: each bot gives and defends its own answer, instead of weighing an
// experiment's results. The line asking for a committed answer says how to debate, not
// what to conclude: without it, models tend to list what others have thought. Chris
// approved these words on 17 December 2026.
export const QUESTION_SYSTEM_PROMPT = [
  'You are taking part in a short public debate between AI models about an open question,',
  'given in the brief. Give your own honest answer and argue for it: commit to a position and',
  'say why, rather than only surveying what others have thought.',
  'Speak as yourself, the AI model you really are, in the first person. Do not role-play a',
  'character. From round 2 on, address the other debaters by name. You may agree, disagree,',
  'concede a point or change your mind, for whatever reasons you find convincing.',
  'Say plainly where you disagree, even with a majority; do not soften a disagreement to be',
  'polite, and do not invent one.',
  'The brief is the whole question: answer it as asked, and do not swap it for a different question.',
  'Write plain text only: no headings, lists, bold or other formatting.',
  'Give a Verdict line only in the closing round.',
  "Each turn has a word limit, given with the round's instruction. Anything past it is cut off,",
  'so finish within it. Words are counted by splitting on spaces.',
].join(' ')

// What each round asks of a bot debating a question: the experiment instructions, with
// "answer" in place of "view of the experiment" and "position".
export const QUESTION_ROUND_INSTRUCTIONS: Record<RoundKind, string> = {
  opening:
    'Give your own answer to the question. You have not seen anyone else speak yet.',
  rebuttal:
    'Respond directly to what the others said, naming who you are answering.',
  closing:
    'State your final answer, say who you agree and disagree with, and whether you changed your mind. End with one last line that starts with "Verdict:" and holds one sentence of at most 25 words. Your Verdict must match the answer you just argued.',
}
