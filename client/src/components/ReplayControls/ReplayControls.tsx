import type { ReplayEvent, ReplaySpeed, ReplayState } from '../../types/replay'
import styles from './ReplayControls.module.css'

const SPEEDS: ReplaySpeed[] = [1, 2, 4]

interface ReplayControlsProps {
  state: ReplayState
  send: (event: ReplayEvent) => void
}

// The replay's buttons: Play (or Pause, Resume, Replay as the replay goes on), Show all
// to skip to the end, and the speed. They are ordinary buttons, so they work by keyboard;
// the chosen speed is marked with aria-pressed so screen readers hear which it is.
export function ReplayControls({ state, send }: ReplayControlsProps) {
  const playing = state.status === 'playing'
  const done = state.status === 'done'
  const mainLabel = playing
    ? 'Pause'
    : state.status === 'paused'
      ? 'Resume'
      : done
        ? 'Replay'
        : 'Play the debate'

  return (
    <div className={styles.controls}>
      <button
        type="button"
        className={styles.main}
        onClick={() =>
          send({ type: playing ? 'pause' : done ? 'restart' : 'play' })
        }
      >
        {mainLabel}
      </button>
      {!done && (
        <button type="button" onClick={() => send({ type: 'skip' })}>
          Show all
        </button>
      )}
      {!done && (
        <div className={styles.speeds} role="group" aria-label="Replay speed">
          {SPEEDS.map((speed) => (
            <button
              key={speed}
              type="button"
              aria-pressed={state.speed === speed}
              onClick={() => send({ type: 'speed', speed })}
            >
              {speed}×
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
