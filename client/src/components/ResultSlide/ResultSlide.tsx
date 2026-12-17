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

// One slide of the results slideshow: a vault or experiment, our summary of what the bots
// argued about, and a link to the whole debate. A debate with no summary yet shows every
// bot's one-line verdict instead, as does an answer cached from before slides carried
// summaries, so a slide is never empty. Screen readers hear it as a slide, such as "2 of 3".
export function ResultSlide({ slide, position, count }: ResultSlideProps) {
  const label = vaultLabel(slide.vault.kind, slide.vault.number)
  const highlights = slide.highlights ?? []
  return (
    <div
      className={styles.slide}
      role="group"
      aria-roledescription="slide"
      aria-label={`${position} of ${count}`}
    >
      <p className={styles.eyebrow}>{label}</p>
      <h2 className={styles.title}>{slide.vault.title}</h2>
      {highlights.length > 0 ? (
        <>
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
        </>
      ) : (
        <VerdictList verdicts={slide.verdicts} />
      )}
      <Link
        className={styles.link}
        to={vaultPath(slide.vault.kind, slide.vault.slug)}
      >
        Read the {label} debate
      </Link>
    </div>
  )
}
