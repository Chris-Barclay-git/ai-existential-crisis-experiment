import type { VaultKind } from './vaultKind'
import type { DebateHighlight } from './debateHighlight'
import type { Verdict } from './verdict'

// One slide of the home page results slideshow, as GET /api/results sends it: a vault, its
// debate and each bot's verdict. It matches the server's types/resultSlide.ts.
export interface ResultSlide {
  debateId: number
  featured: boolean
  vault: {
    kind: VaultKind
    number: number
    slug: string
    title: string
  }
  verdicts: Verdict[]
  highlights: DebateHighlight[] // what they argued about; empty if not written yet
}
