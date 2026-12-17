// Where the home page results slideshow has got to.
export interface SlideshowState {
  index: number // the slide on screen, from 0
  count: number // how many slides there are
  isPaused: boolean // the visitor pressed Pause, so it stays until Play
  isHeld: boolean // the pointer is over it or focus is inside it, so it waits for now
}

// Everything that can happen to the slideshow: a button press, the pointer or focus
// coming and going, or the timer ticking.
export type SlideshowEvent =
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'tick' }
  | { type: 'pause' }
  | { type: 'play' }
  | { type: 'hold' }
  | { type: 'release' }
