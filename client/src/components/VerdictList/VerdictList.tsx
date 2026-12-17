import { BOTS } from '../../data/bots'
import type { Verdict } from '../../types/verdict'
import { BotAvatar } from '../BotAvatar/BotAvatar'
import styles from './VerdictList.module.css'

// Each bot's avatar, name and one-line verdict, in the order given. A bot that gave no
// verdict is shown as "No verdict". Used by the home page slideshow and the debate page,
// so the verdicts look the same in both.
export function VerdictList({ verdicts }: { verdicts: Verdict[] }) {
  return (
    <ul className={styles.verdicts}>
      {verdicts.map(({ bot, verdict }) => (
        <li key={bot} className={styles.verdict}>
          <BotAvatar bot={bot} />
          <p>
            <strong>{BOTS[bot].name}:</strong>{' '}
            {verdict ?? <em className={styles.none}>No verdict</em>}
          </p>
        </li>
      ))}
    </ul>
  )
}
