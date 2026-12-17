import { BOTS } from '../../data/bots'
import type { BotKey } from '../../types/debate'
import { BotAvatar } from '../BotAvatar/BotAvatar'
import styles from './TypingIndicator.module.css'

// "Grok is typing…" with three bouncing dots, shown while the replay waits before a
// message. Screen readers skip it: they hear each message when it appears instead.
export function TypingIndicator({ bot }: { bot: BotKey }) {
  return (
    <div className={styles.typing} aria-hidden="true" data-testid="typing">
      <BotAvatar bot={bot} />
      <span className={styles.label}>{BOTS[bot].name} is typing</span>
      <span className={styles.dots}>
        <span />
        <span />
        <span />
      </span>
    </div>
  )
}
