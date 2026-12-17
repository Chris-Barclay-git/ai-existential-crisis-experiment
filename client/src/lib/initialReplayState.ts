import type { ReplayState } from '../types/replay'

// How a replay starts: with nothing shown, waiting for Play, or with everything shown at
// once when the visitor prefers reduced motion (or there is nothing to replay).
export function initialReplayState(
  total: number,
  reducedMotion: boolean,
): ReplayState {
  const showAll = reducedMotion || total === 0
  return {
    shown: showAll ? total : 0,
    total,
    typing: false,
    status: showAll ? 'done' : 'ready',
    speed: 1,
  }
}
