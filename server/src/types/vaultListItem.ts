// One vault in the site's vault list, with the debate its link opens.
export interface VaultListItem {
  number: number
  slug: string // used in page addresses, e.g. vault-11
  title: string
  teaser: string
  debateId: number
}
