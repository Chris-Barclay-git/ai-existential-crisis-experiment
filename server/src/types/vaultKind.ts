// What a debate is about: one of the vaults, one of the experimental scenarios that aren't
// vaults, or an open question. All three live in the vaults table, told apart by this,
// and each kind has its own numbers, its own page addresses and its own section of the
// home page. A question is debated with its own prompts (see runner/prompts/promptSets.ts).
export type VaultKind = 'vault' | 'experiment' | 'question'
