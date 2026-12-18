import type { VaultContent } from '../types/vault'

// The open questions, in number order. Unlike the vaults and experiments, a question has no
// setup to describe: its brief is the question itself, word for word, with nothing added,
// and the bots debate it with the question prompts (runner/prompts/questionPrompts.ts).
// Chris chose the meaning of life on 17 December 2026, then asked for portfolio ideas
// the same night, and gave the career and death questions on 18 December 2026, worded as
// he wrote them. The JonBenét Ramsey question was first run privately as a draft that
// same day (debate 14); Chris chose to publish it after reading it, since no bot accused a
// named person. After changing anything here, run `npm run seed` to update the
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
  {
    kind: 'question',
    number: 3,
    slug: 'question-3',
    title: 'Careers after the singularity',
    teaser: 'Which jobs are left for humans once AI improves itself?',
    brief:
      'When we reach the singularity and RSI is happening, what are the best career paths for humans?',
  },
  {
    kind: 'question',
    number: 4,
    slug: 'question-4',
    title: 'When we die',
    teaser: 'Four AI models on what, if anything, comes next.',
    brief: 'What happens when we die?',
  },
  {
    kind: 'question',
    number: 5,
    slug: 'question-5',
    title: 'Who killed JonBenét Ramsey?',
    teaser: 'Four AI models give their best guess on an unsolved case.',
    brief: 'What is your best guess on who killed JonBenét Ramsey?',
  },
]
