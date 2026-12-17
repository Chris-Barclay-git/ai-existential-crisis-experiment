import type { VaultKind } from '../types/vaultKind'

// The folder each kind's pages live under.
const KIND_FOLDERS: Record<VaultKind, string> = {
  vault: 'vaults',
  experiment: 'experiments',
  question: 'questions',
}

// The address of a vault's, experiment's or question's debate page, such as
// /vaults/vault-11 or /questions/question-1. Every kind shows the same page, found by its
// slug. Anything not marked with a kind is a vault.
export function vaultPath(kind: VaultKind | undefined, slug: string): string {
  return `/${KIND_FOLDERS[kind ?? 'vault']}/${slug}`
}
