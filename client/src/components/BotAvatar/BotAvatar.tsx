import type { CSSProperties } from 'react'
import { BOTS } from '../../data/bots'
import type { BotKey } from '../../types/debate'
import styles from './BotAvatar.module.css'

// A round avatar with the bot's two-letter initials in white on its colour. It is hidden
// from screen readers, because the bot's name is always written next to it.
export function BotAvatar({ bot }: { bot: BotKey }) {
  const look = BOTS[bot]
  return (
    <span
      className={styles.avatar}
      style={{ '--bot-colour': look.colour } as CSSProperties}
      aria-hidden="true"
      data-testid={`avatar-${bot}`}
    >
      {look.initials}
    </span>
  )
}
