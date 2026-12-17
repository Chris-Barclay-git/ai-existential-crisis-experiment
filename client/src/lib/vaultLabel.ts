import type { VaultKind } from '../types/vaultKind'

// What the site calls a vault or experiment above its title and in its links, such as
// "Vault 11" or "Experiment 1". Anything not marked as an experiment is a vault, so an
// answer cached from before experiments existed still reads correctly.
export function vaultLabel(
  kind: VaultKind | undefined,
  number: number,
): string {
  return `${kind === 'experiment' ? 'Experiment' : 'Vault'} ${number}`
}
