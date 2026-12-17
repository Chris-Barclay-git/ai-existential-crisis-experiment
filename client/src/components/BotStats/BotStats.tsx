import { useId, useState, type CSSProperties } from 'react'
import { BOTS } from '../../data/bots'
import { ROUND_KINDS, ROUND_LABELS } from '../../data/rounds'
import { usePrompts } from '../../hooks/usePrompts'
import { fetchPrompts } from '../../lib/fetchPrompts'
import { formatCost } from '../../lib/formatCost'
import { formatLatency } from '../../lib/formatLatency'
import { formatTokens } from '../../lib/formatTokens'
import type { Participant } from '../../types/debate'
import type { DebatePrompts } from '../../types/debatePrompts'
import { BotUsageBar } from '../BotUsageBar/BotUsageBar'
import { ModelBadge } from '../ModelBadge/ModelBadge'
import styles from './BotStats.module.css'

interface BotStatsProps {
  participant: Participant
  debateId: number
  wordBudget: number
  loadPrompts?: (debateId: number) => Promise<DebatePrompts>
}

// One bot's card under the debate: its exact model, the words it used out of its budget,
// its tokens, cost, average response time and missed turns, the prices its cost was
// worked out from, and the settings its company was sent. "What this bot saw" opens the
// rules and each prompt it was sent, which are only loaded when it is first opened.
export function BotStats({
  participant,
  debateId,
  wordBudget,
  loadPrompts = fetchPrompts,
}: BotStatsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const prompts = usePrompts(debateId, isOpen, loadPrompts)
  const panelId = useId()
  const look = BOTS[participant.bot]
  const { stats, prices, settingsSent } = participant
  const hasSettings = Object.keys(settingsSent).length > 0
  // Prices per million tokens, shown as recorded rather than rounded to the cent.
  const dollars = (usd: number) =>
    `US$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`

  return (
    <article
      className={styles.card}
      style={{ '--bot-colour': look.colour } as CSSProperties}
      aria-label={`${look.name}'s stats`}
    >
      <h3 className={styles.name}>
        {look.name} <ModelBadge modelId={participant.modelId} />
      </h3>

      <BotUsageBar
        bot={participant.bot}
        used={stats.wordsUsed}
        budget={wordBudget}
      />

      <dl className={styles.figures}>
        <div>
          <dt>Tokens in</dt>
          <dd>{formatTokens(stats.inputTokens)}</dd>
        </div>
        <div>
          <dt>Tokens out</dt>
          <dd>{formatTokens(stats.outputTokens)}</dd>
        </div>
        <div>
          <dt>Thinking</dt>
          <dd>
            {stats.reasoningTokens === null
              ? 'Not reported'
              : formatTokens(stats.reasoningTokens)}
          </dd>
        </div>
        <div>
          <dt>Cost</dt>
          <dd>{formatCost(stats.costUsd)}</dd>
        </div>
        <div>
          <dt>Average reply time</dt>
          <dd>{formatLatency(stats.averageLatencyMs)}</dd>
        </div>
        <div>
          <dt>Missed turns</dt>
          <dd>{stats.noReplies}</dd>
        </div>
      </dl>

      <p className={styles.note}>
        {prices
          ? `Priced at ${dollars(prices.inputPerMillion)} in and ${dollars(prices.outputPerMillion)} out per million tokens, checked ${prices.checkedOn}.`
          : 'Prices not recorded.'}
      </p>

      {hasSettings && (
        <details className={styles.settings}>
          <summary>Settings sent</summary>
          <pre>{JSON.stringify(settingsSent, null, 2)}</pre>
        </details>
      )}

      <button
        type="button"
        className={styles.toggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(!isOpen)}
      >
        What this bot saw
      </button>

      <div id={panelId} className={styles.saw} hidden={!isOpen}>
        {isOpen && prompts.status === 'loading' && (
          <p role="status">Loading what {look.name} saw…</p>
        )}
        {isOpen && prompts.status === 'error' && <p>{prompts.message}</p>}
        {isOpen && prompts.status === 'ready' && (
          <>
            <h4>The rules every bot got</h4>
            <pre>{prompts.prompts.systemPrompt}</pre>
            {prompts.prompts.turns
              .filter((turn) => turn.bot === participant.bot)
              .map((turn) => {
                const kind = ROUND_KINDS[turn.round - 1]
                return (
                  <section key={turn.turn}>
                    <h4>
                      Round {turn.round}
                      {kind ? `: ${ROUND_LABELS[kind]}` : ''}
                    </h4>
                    <pre>{turn.promptText}</pre>
                  </section>
                )
              })}
          </>
        )}
      </div>
    </article>
  )
}
