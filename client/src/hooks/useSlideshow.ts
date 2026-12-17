import { useEffect, useReducer } from 'react'
import { SLIDE_MS } from '../data/slideshow'
import { nextSlide } from '../lib/nextSlide'
import type { SlideshowEvent, SlideshowState } from '../types/slideshow'

// Runs the results slideshow. Every rule is in nextSlide; this hook only keeps the state
// and sends a tick once a slide has been up long enough. Moving to a slide by hand starts
// the wait again. It never moves by itself when the visitor prefers reduced motion.
export function useSlideshow(
  count: number,
  reducedMotion: boolean,
): [SlideshowState, (event: SlideshowEvent) => void] {
  const [state, dispatch] = useReducer(nextSlide, {
    index: 0,
    count,
    isPaused: false,
    isHeld: false,
  })

  useEffect(() => {
    if (reducedMotion || state.isPaused || state.isHeld || state.count < 2) {
      return
    }
    const timerId = setTimeout(() => dispatch({ type: 'tick' }), SLIDE_MS)
    return () => clearTimeout(timerId)
  }, [state.index, state.isPaused, state.isHeld, state.count, reducedMotion])

  return [state, dispatch]
}
