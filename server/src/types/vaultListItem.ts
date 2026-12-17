import type { VaultKind } from './vaultKind'

// One vault or experiment in the site's lists, with the debate its link opens.
export interface VaultListItem {
  kind: VaultKind
  number: number
  slug: string // used in page addresses, e.g. vault-11 or experiment-1
  title: string
  teaser: string
  debateId: number
}
