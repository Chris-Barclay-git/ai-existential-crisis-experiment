import type { DebateHighlight } from './debateHighlight'
import type { BotKey } from './models'
import type { VaultKind } from './vaultKind'

// One slide of the home page results slideshow: a vault or experiment, its debate, our
// summary of what the bots argued about, and each bot's verdict.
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
  highlights: DebateHighlight[] // what they argued about; empty if not written yet
}
