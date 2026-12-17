import { ROUND_LABELS } from '../../data/rounds'
import type { RoundKind } from '../../types/debate'
import styles from './RoundDivider.module.css'

// The heading between rounds of the chat, such as "Round 2: Rebuttal". It is a real
// heading, so screen reader users can jump from round to round.
export function RoundDivider({
  round,
  kind,
}: {
  round: number
  kind: RoundKind
}) {
  return (
    <h2 className={styles.divider}>
      Round {round}: {ROUND_LABELS[kind]}
    </h2>
  )
}
