import type { VaultKind } from '../types/vaultKind'

// What the runner calls a vault or experiment when it reports on one, such as "Vault 11"
// or "Experiment 1", so a debate's subject is never confused with another of its number.
export function vaultLabel(kind: VaultKind, number: number): string {
  return `${kind === 'experiment' ? 'Experiment' : 'Vault'} ${number}`
}
