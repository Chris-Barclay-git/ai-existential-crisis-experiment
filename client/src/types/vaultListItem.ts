// One vault in the home page's vault list, as GET /api/vaults sends it, with the debate its
// link opens. It matches the server's types/vaultListItem.ts.
export interface VaultListItem {
  number: number
  slug: string // used in page addresses, e.g. vault-11
  title: string
  teaser: string
  debateId: number
}
