import { Link } from 'react-router'
import { vaultLabel } from '../../lib/vaultLabel'
import { vaultPath } from '../../lib/vaultPath'
import type { ResultSlide as Slide } from '../../types/resultSlide'
import { VerdictList } from '../VerdictList/VerdictList'
import styles from './ResultSlide.module.css'

interface ResultSlideProps {
  slide: Slide
  position: number // from 1
  count: number
}

// One slide of the results slideshow: a vault or experiment, every bot's one-line verdict on it, and a
// link to the whole debate. Screen readers hear it as a slide, such as "2 of 3".
export function ResultSlide({ slide, position, count }: ResultSlideProps) {
  const label = vaultLabel(slide.vault.kind, slide.vault.number)
  return (
    <div
      className={styles.slide}
      role="group"
      aria-roledescription="slide"
      aria-label={`${position} of ${count}`}
    >
      <p className={styles.eyebrow}>{label}</p>
      <h2 className={styles.title}>{slide.vault.title}</h2>
      <VerdictList verdicts={slide.verdicts} />
      <Link
        className={styles.link}
        to={vaultPath(slide.vault.kind, slide.vault.slug)}
      >
        Read the {label} debate
      </Link>
    </div>
  )
}
