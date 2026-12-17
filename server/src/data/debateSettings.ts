// Settings every bot gets the same, as far as each provider allows.

// How hard each model thinks before replying. All four flagship models accept 'medium'.
// Chris chose medium over low on 17 December 2026.
export const REASONING_EFFORT = 'medium' as const

// A generous ceiling on each reply, the same for every bot. It includes hidden thinking,
// so it must leave room for that as well as a 100-word reply. Words, not tokens, are what
// the debate's budgets enforce.
export const MAX_TOKENS = 1500

// The ceiling for the one retry after a reply that ran out of room with no text.
export const RETRY_MAX_TOKENS = 3000
