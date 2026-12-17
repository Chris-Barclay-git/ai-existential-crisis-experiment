import type { VaultKind } from '../types/vaultKind'

// The address of a vault's or experiment's debate page, such as /vaults/vault-11 or
// /experiments/experiment-1. Both kinds show the same page, found by its slug.
export function vaultPath(kind: VaultKind | undefined, slug: string): string {
  return `/${kind === 'experiment' ? 'experiments' : 'vaults'}/${slug}`
}
