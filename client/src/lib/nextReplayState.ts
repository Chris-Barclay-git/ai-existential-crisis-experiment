import type { ReplayEvent, ReplayState } from '../types/replay'

// Works out what the replay looks like after one event. It is pure, with no timers, so
// every rule of the replay is here and tested without waiting on a clock; useReplay only
// sends it a tick when the time comes.
//
// - play starts or resumes; from the end, it starts again from the first message.
// - pause stops where it is.
// - tick, while playing, first shows the next bot typing, then shows its message.
//   After the last message, the replay is done.
// - skip shows every message at once.
// - restart clears the chat and plays from the first message.
// - speed changes how fast it goes, without stopping.
export function nextReplayState(
  state: ReplayState,
  event: ReplayEvent,
): ReplayState {
  switch (event.type) {
    case 'play':
      if (state.status === 'done') {
        return { ...state, shown: 0, typing: false, status: 'playing' }
      }
      return { ...state, status: 'playing' }

    case 'pause':
      return state.status === 'playing' ? { ...state, status: 'paused' } : state

    case 'tick': {
      if (state.status !== 'playing') {
        return state
      }
      if (state.shown >= state.total) {
        return { ...state, typing: false, status: 'done' }
      }
      if (!state.typing) {
        return { ...state, typing: true }
      }
      const shown = state.shown + 1
      return {
        ...state,
        shown,
        typing: false,
        status: shown >= state.total ? 'done' : 'playing',
      }
    }

    case 'skip':
      return { ...state, shown: state.total, typing: false, status: 'done' }

    case 'restart':
      return {
        ...state,
        shown: 0,
        typing: false,
        status: state.total === 0 ? 'done' : 'playing',
      }

    case 'speed':
      return { ...state, speed: event.speed }
  }
}
