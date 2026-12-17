import type { VaultKind } from './vaultKind'

// The debate a vault or experiment shows on the site, with its own details.
export interface ShownDebate {
  debateId: number
  featured: boolean
  vault: {
    kind: VaultKind
    number: number
    slug: string
    title: string
    teaser: string
  }
}
