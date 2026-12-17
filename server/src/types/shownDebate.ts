// The debate a vault shows on the site, with the vault's own details.
export interface ShownDebate {
  debateId: number
  featured: boolean
  vault: {
    number: number
    slug: string
    title: string
    teaser: string
  }
}
