import type { ReplayState } from '../types/replay'

// How long to wait before the replay's next tick, in milliseconds. While a bot is shown
// typing, the wait grows with the length of its reply, between about 1 and 3.5 seconds,
// so a long reply takes longer to "type". Between messages there is a short pause, shorter
// before the very first. A faster speed divides every wait.
export function replayDelay(state: ReplayState, nextWords: number): number {
  const wait = state.typing
    ? Math.min(3500, Math.max(900, 700 + nextWords * 20))
    : state.shown === 0
      ? 300
      : 700
  return Math.round(wait / state.speed)
}
