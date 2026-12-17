import type { RoundKind } from '../types/debate'

// The three rounds in order, so round 2 is ROUND_KINDS[1].
export const ROUND_KINDS: RoundKind[] = ['opening', 'rebuttal', 'closing']

// What each round is called on the page.
export const ROUND_LABELS: Record<RoundKind, string> = {
  opening: 'Opening',
  rebuttal: 'Rebuttal',
  closing: 'Closing',
}
