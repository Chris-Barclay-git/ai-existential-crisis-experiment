import { useEffect, useState } from 'react'
import { fetchResults } from '../lib/fetchResults'
import type { ResultSlide } from '../types/resultSlide'

// The three situations the results slideshow can be in.
export type ResultsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; slides: ResultSlide[] }

// Loads the slideshow's results once, when the home page opens. If the page goes away
// before they arrive, the answer is ignored. `load` defaults to the real fetcher; tests
// pass in a fake one.
export function useResults(
  load: () => Promise<ResultSlide[]> = fetchResults,
): ResultsState {
  const [state, setState] = useState<ResultsState>({ status: 'loading' })

  useEffect(() => {
    let isStillWanted = true

    load()
      .then((slides) => {
        if (isStillWanted) {
          setState({ status: 'ready', slides })
        }
      })
      .catch((error: Error) => {
        if (isStillWanted) {
          setState({ status: 'error', message: error.message })
        }
      })

    return () => {
      isStillWanted = false
    }
  }, [load])

  return state
}
