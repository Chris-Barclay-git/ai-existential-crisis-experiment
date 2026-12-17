import { useEffect, useReducer } from 'react'
import { initialReplayState } from '../lib/initialReplayState'
import { nextReplayState } from '../lib/nextReplayState'
import { replayDelay } from '../lib/replayDelay'
import type { Message } from '../types/debate'
import type { ReplayEvent, ReplayState } from '../types/replay'

// Runs the replay of a debate's messages. Every rule is in nextReplayState; this hook only
// keeps the state and, while it is playing, sends a tick after the right wait. If the
// visitor turns on reduced motion part way through, the rest is shown at once.
export function useReplay(
  messages: Message[],
  reducedMotion: boolean,
): [ReplayState, (event: ReplayEvent) => void] {
  const [state, dispatch] = useReducer(nextReplayState, undefined, () =>
    initialReplayState(messages.length, reducedMotion),
  )

  useEffect(() => {
    if (reducedMotion) {
      dispatch({ type: 'skip' })
    }
  }, [reducedMotion])

  const nextWords = messages[state.shown]?.words ?? 0

  useEffect(() => {
    if (state.status !== 'playing') {
      return
    }
    const timerId = setTimeout(
      () => dispatch({ type: 'tick' }),
      replayDelay(state, nextWords),
    )
    return () => clearTimeout(timerId)
  }, [state, nextWords])

  return [state, dispatch]
}
