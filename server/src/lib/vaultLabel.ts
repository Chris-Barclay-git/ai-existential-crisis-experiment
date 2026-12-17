import type { VaultKind } from '../types/vaultKind'

// The word each kind is called by, before its number.
const KIND_WORDS: Record<VaultKind, string> = {
  vault: 'Vault',
  experiment: 'Experiment',
  question: 'Question',
}

// What the runner calls a vault, experiment or question when it reports on one, such as
// "Vault 11" or "Question 1", so a debate's subject is never confused with another of its
// number.
export function vaultLabel(kind: VaultKind, number: number): string {
  return `${KIND_WORDS[kind]} ${number}`
}
