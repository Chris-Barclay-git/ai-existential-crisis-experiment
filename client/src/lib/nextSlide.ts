import type { SlideshowEvent, SlideshowState } from '../types/slideshow'

// Works out which slide is on screen after one event. It is pure, with no timers, so every
// rule of the slideshow is here and tested without a clock; useSlideshow only sends it a
// tick when the time comes.
//
// - next and previous move one slide, wrapping from the last to the first and back,
//   whether or not it is paused, since the visitor asked.
// - tick moves on by itself, but not while paused or held.
// - pause and play stop and start it moving by itself.
// - hold and release keep it still while the pointer is over it or focus is inside it.
// With one slide or none, nothing moves.
export function nextSlide(
  state: SlideshowState,
  event: SlideshowEvent,
): SlideshowState {
  const move = (step: number) =>
    state.count < 2
      ? state
      : { ...state, index: (state.index + step + state.count) % state.count }

  switch (event.type) {
    case 'next':
      return move(1)
    case 'previous':
      return move(-1)
    case 'tick':
      return state.isPaused || state.isHeld ? state : move(1)
    case 'pause':
      return { ...state, isPaused: true }
    case 'play':
      return { ...state, isPaused: false }
    case 'hold':
      return { ...state, isHeld: true }
    case 'release':
      return { ...state, isHeld: false }
  }
}
