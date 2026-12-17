import type { Verdict } from './verdict'

// One slide of the home page results slideshow, as GET /api/results sends it: a vault, its
// debate and each bot's verdict. It matches the server's types/resultSlide.ts.
export interface ResultSlide {
  debateId: number
  featured: boolean
  vault: {
    number: number
    slug: string
    title: string
  }
  verdicts: Verdict[]
}
