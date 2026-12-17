import { useEffect, useRef, useState } from 'react'
import { ROUND_KINDS } from '../../data/rounds'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { useReplay } from '../../hooks/useReplay'
import { announceMessage } from '../../lib/announceMessage'
import type { Message, Participant } from '../../types/debate'
import { ChatMessage } from '../ChatMessage/ChatMessage'
import { ReplayControls } from '../ReplayControls/ReplayControls'
import { RoundDivider } from '../RoundDivider/RoundDivider'
import { TypingIndicator } from '../TypingIndicator/TypingIndicator'
import styles from './ChatRoom.module.css'

interface ChatRoomProps {
  messages: Message[]
  participants: Participant[]
}

// The debate as a group chat that replays one message at a time: a heading before each
// round, a typing indicator before each message, and the replay buttons kept at the
// bottom of the screen. Each new message is read out to screen readers as it appears.
// When the visitor prefers reduced motion, everything is shown at once with no buttons.
export function ChatRoom({ messages, participants }: ChatRoomProps) {
  const reducedMotion = usePrefersReducedMotion()
  const [state, send] = useReplay(messages, reducedMotion)
  const [announcement, setAnnouncement] = useState('')
  const shownBefore = useRef(state.shown)
  const end = useRef<HTMLDivElement>(null)

  const visible = messages.slice(0, state.shown)
  const next = messages[state.shown]
  const settingsFor = (bot: Message['bot']) =>
    participants.find((p) => p.bot === bot)?.settingsSent

  // Read out a message when the replay shows it, and bring it into view.
  useEffect(() => {
    const before = shownBefore.current
    shownBefore.current = state.shown
    if (state.shown === before + 1) {
      setAnnouncement(announceMessage(messages[state.shown - 1]))
      end.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
    } else if (state.shown > before + 1) {
      setAnnouncement(`Showing all ${state.shown} messages.`)
    }
  }, [state.shown, messages])

  return (
    <section className={styles.room} aria-label="The debate">
      {visible.map((message, index) => {
        const newRound =
          index === 0 || visible[index - 1].round !== message.round
        const kind = ROUND_KINDS[message.round - 1]
        return (
          <div key={message.turn}>
            {newRound && kind && (
              <RoundDivider round={message.round} kind={kind} />
            )}
            <ChatMessage
              message={message}
              settingsSent={settingsFor(message.bot)}
            />
          </div>
        )
      })}

      {state.status === 'playing' && state.typing && next && (
        <>
          {(state.shown === 0 ||
            messages[state.shown - 1].round !== next.round) &&
            ROUND_KINDS[next.round - 1] && (
              <RoundDivider
                round={next.round}
                kind={ROUND_KINDS[next.round - 1]}
              />
            )}
          <TypingIndicator bot={next.bot} />
        </>
      )}

      {state.status === 'ready' && (
        <p className={styles.hint}>
          Press play to watch the debate unfold one message at a time, or show
          it all at once to read it.
        </p>
      )}

      <div ref={end} />

      <div className={styles.liveRegion} aria-live="polite">
        {announcement}
      </div>

      {!reducedMotion && messages.length > 0 && (
        <div className={styles.controlsBar}>
          <ReplayControls state={state} send={send} />
        </div>
      )}
    </section>
  )
}
