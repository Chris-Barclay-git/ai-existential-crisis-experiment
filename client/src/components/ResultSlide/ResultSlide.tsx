import { Link } from 'react-router'
import { BOTS } from '../../data/bots'
import type { ResultSlide as Slide } from '../../types/resultSlide'
import { BotAvatar } from '../BotAvatar/BotAvatar'
import styles from './ResultSlide.module.css'

interface ResultSlideProps {
  slide: Slide
  position: number // from 1
  count: number
}

// One slide of the results slideshow: a vault, every bot's one-line verdict on it, and a
// link to the whole debate. A bot that gave no verdict is shown as "No verdict". Screen
// readers hear it as a slide, such as "2 of 3".
export function ResultSlide({ slide, position, count }: ResultSlideProps) {
  return (
    <div
      className={styles.slide}
      role="group"
      aria-roledescription="slide"
      aria-label={`${position} of ${count}`}
    >
      <p className={styles.eyebrow}>Vault {slide.vault.number}</p>
      <h2 className={styles.title}>{slide.vault.title}</h2>

      <ul className={styles.verdicts}>
        {slide.verdicts.map(({ bot, verdict }) => (
          <li key={bot} className={styles.verdict}>
            <BotAvatar bot={bot} />
            <p>
              <strong>{BOTS[bot].name}:</strong>{' '}
              {verdict ?? <em className={styles.none}>No verdict</em>}
            </p>
          </li>
        ))}
      </ul>

      <Link className={styles.link} to={`/vaults/${slide.vault.slug}`}>
        Read the Vault {slide.vault.number} debate
      </Link>
    </div>
  )
}
