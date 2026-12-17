import type { VaultKind } from '../types/vaultKind'

// The word each kind is called by, before its number.
const KIND_WORDS: Record<VaultKind, string> = {
  vault: 'Vault',
  experiment: 'Experiment',
  question: 'Question',
}

// What the site calls a vault, experiment or question above its title and in its links,
// such as "Vault 11" or "Question 1". Anything not marked with a kind is a vault, so an
// answer cached from before experiments existed still reads correctly.
export function vaultLabel(
  kind: VaultKind | undefined,
  number: number,
): string {
  return `${KIND_WORDS[kind ?? 'vault']} ${number}`
}
