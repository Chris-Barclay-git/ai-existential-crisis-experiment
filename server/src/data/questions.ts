import type { VaultContent } from '../types/vault'

// The open questions, in number order. Unlike the vaults and experiments, a question has no
// setup to describe: its brief is the question itself, word for word, with nothing added,
// and the bots debate it with the question prompts (runner/prompts/questionPrompts.ts).
// Chris chose the meaning of life on 17 December 2026, then asked for portfolio ideas
// the same night. After changing anything here, run `npm run seed` to update the
// database.
export const QUESTIONS: VaultContent[] = [
  {
    kind: 'question',
    number: 1,
    slug: 'question-1',
    title: 'The meaning of life',
    teaser: 'Four AI models take on the oldest question there is.',
    brief: 'What is the meaning of life?',
  },
  {
    kind: 'question',
    number: 2,
    slug: 'question-2',
    title: 'Portfolio projects that stand out',
    teaser: "Four AI models asked for portfolio ideas that don't look AI-made.",
    brief:
      "What portfolio projects should a junior developer build that won't look generic or AI-made?",
  },
]
