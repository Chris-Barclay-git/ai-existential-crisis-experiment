// Settings every bot gets the same, as far as each provider allows.

// How hard each model thinks before replying. All four flagship models accept 'medium'.
// Chris chose medium over low on 17 December 2026.
export const REASONING_EFFORT = 'medium' as const

// A generous ceiling on each reply, the same for every bot. It includes hidden thinking,
// so it must leave room for that as well as a 100-word reply. Words, not tokens, are what
// the debate's budgets enforce. Raised from 1,500 on 17 December 2026, after Gemini 4
// Carbon spent all 1,500 thinking at medium effort and wrote nothing.
export const MAX_TOKENS = 4000

// The ceiling for the one retry after a reply that ran out of room with no text.
export const RETRY_MAX_TOKENS = 8000

// The most words a bot may use in one turn.
export const TURN_WORD_CAP = 100

// The most words a bot may use in the whole debate. Less than three full turns, so every
// bot has to save words somewhere.
export const DEBATE_WORD_BUDGET = 250

// Below this many words left, a closing turn is told to give one short line and its
// verdict only.
export const LOW_WORDS = 30
