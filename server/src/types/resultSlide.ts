import type { BotKey } from './models'
import type { VaultKind } from './vaultKind'

// One slide of the home page results slideshow: a vault, its debate and each bot's verdict.
export interface ResultSlide {
  debateId: number
  featured: boolean
  vault: {
    kind: VaultKind
    number: number
    slug: string
    title: string
  }
  verdicts: {
    bot: BotKey
    verdict: string | null // null when the bot gave none, shown as "No verdict"
  }[]
}
