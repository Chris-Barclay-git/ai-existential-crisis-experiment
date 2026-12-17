import type { FocusEvent } from 'react'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { useSlideshow } from '../../hooks/useSlideshow'
import type { ResultSlide as Slide } from '../../types/resultSlide'
import { ResultSlide } from '../ResultSlide/ResultSlide'
import styles from './ResultsSlideshow.module.css'

// The home page results: one slide per vault with every bot's verdict, moving on by
// itself every few seconds, with buttons to go back, go on and pause. It follows the usual
// accessible carousel pattern: the pointer resting on it holds it still for as long as it
// stays, and focus coming into it pauses it until Play is pressed. While it moves by
// itself, screen readers are not interrupted; once it is still, they hear each new slide.
// It never moves by itself when the visitor prefers reduced motion, and a single slide has
// no buttons.
export function ResultsSlideshow({ slides }: { slides: Slide[] }) {
  const reducedMotion = usePrefersReducedMotion()
  const [state, send] = useSlideshow(slides.length, reducedMotion)
  const hasControls = slides.length > 1
  const isMoving =
    hasControls && !reducedMotion && !state.isPaused && !state.isHeld

  // Pause when focus arrives from outside, not when it moves between the buttons.
  const pauseOnEntry = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      send({ type: 'pause' })
    }
  }

  if (slides.length === 0) {
    return (
      <p className={styles.empty}>
        The first debates are on their way. Check back soon.
      </p>
    )
  }

  const slide = slides[state.index]

  return (
    <section
      className={styles.slideshow}
      aria-roledescription="carousel"
      aria-label="Results"
      onMouseEnter={() => send({ type: 'hold' })}
      onMouseLeave={() => send({ type: 'release' })}
      onFocus={hasControls && !reducedMotion ? pauseOnEntry : undefined}
    >
      {hasControls && (
        <div className={styles.controls}>
          {!reducedMotion && (
            <button
              type="button"
              className={styles.pause}
              aria-label={
                state.isPaused ? 'Play the slideshow' : 'Pause the slideshow'
              }
              onClick={() => send({ type: state.isPaused ? 'play' : 'pause' })}
            >
              {state.isPaused ? 'Play' : 'Pause'}
            </button>
          )}
          <div className={styles.steps}>
            <button
              type="button"
              className={styles.step}
              onClick={() => send({ type: 'previous' })}
              aria-label="Previous slide"
            >
              ‹
            </button>
            <span className={styles.count} aria-hidden="true">
              {state.index + 1} / {slides.length}
            </span>
            <button
              type="button"
              className={styles.step}
              onClick={() => send({ type: 'next' })}
              aria-label="Next slide"
            >
              ›
            </button>
          </div>
        </div>
      )}

      <div aria-live={isMoving ? 'off' : 'polite'}>
        <ResultSlide
          key={slide.debateId}
          slide={slide}
          position={state.index + 1}
          count={slides.length}
        />
      </div>
    </section>
  )
}
