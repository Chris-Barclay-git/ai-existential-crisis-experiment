import type { CSSProperties } from 'react'
import { BOTS } from '../../data/bots'
import type { BotKey } from '../../types/debate'
import styles from './BotUsageBar.module.css'

interface BotUsageBarProps {
  bot: BotKey
  used: number
  budget: number
}

// A bar in the bot's colour showing how many of its words for the whole debate it has
// used, with the count written beside it. Screen readers hear it as a progress bar,
// such as "Claude's words: 120 of 250 words".
export function BotUsageBar({ bot, used, budget }: BotUsageBarProps) {
  const look = BOTS[bot]
  const shown = Math.min(budget, Math.max(0, used))
  const percent = budget > 0 ? (shown / budget) * 100 : 0
  const text = `${shown} of ${budget} words`

  return (
    <div className={styles.usage}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={`${look.name}'s words`}
        aria-valuemin={0}
        aria-valuemax={budget}
        aria-valuenow={shown}
        aria-valuetext={text}
        style={{ '--bot-colour': look.colour } as CSSProperties}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
      <span className={styles.count} aria-hidden="true">
        {text}
      </span>
    </div>
  )
}
