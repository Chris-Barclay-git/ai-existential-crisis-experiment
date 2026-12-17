import type { VaultKind } from './vaultKind'

// A vault as written in data/vaults.ts, or an experiment as written in
// data/experiments.ts, before it has a database id. In the code both are called vaults.
export interface VaultContent {
  kind: VaultKind
  number: number // unique within its kind, e.g. Vault 11 or Experiment 1
  slug: string // used in page addresses, e.g. vault-11 or experiment-1
  title: string
  teaser: string // one line for the vault list
  brief: string // the experiment's setup only, in our own words; what the bots see
}
