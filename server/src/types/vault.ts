// A vault as written in data/vaults.ts, before it has a database id.
export interface VaultContent {
  number: number
  slug: string // used in page addresses, e.g. vault-11
  title: string
  teaser: string // one line for the vault list
  brief: string // the experiment's setup only, in our own words; what the bots see
}
