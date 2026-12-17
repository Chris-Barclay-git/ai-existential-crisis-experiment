import type { CSSProperties } from 'react'
import { BOTS } from '../../data/bots'
import { ROUND_KINDS, ROUND_LABELS } from '../../data/rounds'
import { formatCost } from '../../lib/formatCost'
import { formatLatency } from '../../lib/formatLatency'
import { formatTokens } from '../../lib/formatTokens'
import { missedTurnReason } from '../../lib/missedTurnReason'
import { splitVerdict } from '../../lib/splitVerdict'
import type { Message } from '../../types/debate'
import { BotAvatar } from '../BotAvatar/BotAvatar'
import { ModelBadge } from '../ModelBadge/ModelBadge'
import styles from './ChatMessage.module.css'

interface ChatMessageProps {
  message: Message
  settingsSent?: Record<string, unknown> // what this bot's company was sent, if known
}

// One turn of the debate as a chat bubble: the bot's avatar, name and round, what it
// said, and its verdict on its own line in the closing round. Under the bubble, a small
// line gives the exact model, tokens, cost and response time, and "Settings sent" opens
// to show exactly what the company was sent. A reply cut to fit the word limit is marked,
// and a missed turn is shown as one, with the reason.
export function ChatMessage({ message, settingsSent }: ChatMessageProps) {
  const look = BOTS[message.bot]
  const kind = ROUND_KINDS[message.round - 1]
  const roundLabel = kind ? ROUND_LABELS[kind] : `Round ${message.round}`
  const missed = message.kind === 'no_reply'
  const { paragraphs, verdict } = splitVerdict(message.text, message.verdict)
  const thinking =
    message.reasoningTokens === null
      ? 'thinking not reported'
      : `${formatTokens(message.reasoningTokens)} thinking`
  const hasSettings = settingsSent && Object.keys(settingsSent).length > 0

  return (
    <article
      className={styles.message}
      style={{ '--bot-colour': look.colour } as CSSProperties}
      aria-label={`${look.name}, round ${message.round}`}
    >
      <BotAvatar bot={message.bot} />
      <div className={styles.body}>
        <p className={styles.header}>
          <span className={styles.name}>{look.name}</span>
          <span className={styles.round}>{roundLabel}</span>
        </p>

        {missed ? (
          <p className={styles.missed}>
            {look.name} did not reply this turn.{' '}
            {missedTurnReason(message.finishReason)}
          </p>
        ) : (
          <div className={styles.bubble}>
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            {verdict !== null && (
              <p className={styles.verdict}>
                <strong>Verdict:</strong> {verdict}
              </p>
            )}
          </div>
        )}

        {message.wasShortened && (
          <p className={styles.tag}>Shortened to fit the word limit</p>
        )}

        <p className={styles.meta}>
          <ModelBadge modelId={message.modelId} />
          <span>{formatTokens(message.inputTokens)} in</span>
          <span>{formatTokens(message.outputTokens)} out</span>
          <span>{thinking}</span>
          <span>{formatCost(message.costUsd)}</span>
          <span>{formatLatency(message.latencyMs)}</span>
        </p>

        {hasSettings && (
          <details className={styles.settings}>
            <summary>Settings sent</summary>
            <pre>{JSON.stringify(settingsSent, null, 2)}</pre>
          </details>
        )}
      </div>
    </article>
  )
}
