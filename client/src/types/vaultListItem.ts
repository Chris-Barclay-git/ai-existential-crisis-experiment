import type { VaultKind } from './vaultKind'

// One vault or experiment in the home page's lists, as GET /api/vaults sends it, with the
// debate its link opens. It matches the server's types/vaultListItem.ts.
export interface VaultListItem {
  kind: VaultKind
  number: number
  slug: string // used in page addresses, e.g. vault-11 or experiment-1
  title: string
  teaser: string
  debateId: number
}
