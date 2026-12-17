// Where a replay of the debate has got to.
export type ReplayStatus = 'ready' | 'playing' | 'paused' | 'done'
export type ReplaySpeed = 1 | 2 | 4

export interface ReplayState {
  shown: number // how many messages are on screen, from the first
  total: number // how many messages the debate has
  typing: boolean // whether the next bot is shown typing
  status: ReplayStatus // ready: not started; done: everything is shown
  speed: ReplaySpeed
}

// Everything that can happen to a replay: a button press, or the timer ticking.
export type ReplayEvent =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'tick' }
  | { type: 'skip' }
  | { type: 'restart' }
  | { type: 'speed'; speed: ReplaySpeed }
