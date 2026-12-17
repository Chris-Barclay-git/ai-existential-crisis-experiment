import type { DebateHighlight } from '../../types/debateHighlight'
import styles from './DebateHighlights.module.css'

// "What they argued about": the main points the bots disagreed on and how each ended, in
// our own words, so a visitor gets the shape of the debate before replaying it. A note
// says it is our summary, so nobody mistakes it for a bot's words.
export function DebateHighlights({
  highlights,
}: {
  highlights: DebateHighlight[]
}) {
  return (
    <section className={styles.box} aria-labelledby="highlights-heading">
      <h2 id="highlights-heading">What they argued about</h2>
      <ul className={styles.points}>
        {highlights.map(({ title, text }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        Our summary of the debate, not written by the bots.
      </p>
    </section>
  )
}
