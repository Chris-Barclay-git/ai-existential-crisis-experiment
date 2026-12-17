import { useEffect, useState } from 'react'
import { fetchDebate } from '../lib/fetchDebate'
import type { Debate } from '../types/debate'

// The three situations the debate page can be in.
export type DebateState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; debate: Debate }

// Loads the debate for a vault's page, and loads again if the vault changes. A published
// debate never changes, so it is loaded once, not polled. Each answer is kept with the
// vault it is for, so while another vault's debate loads, the page shows loading rather
// than the old one. `load` defaults to the real fetcher; tests pass in a fake one.
export function useDebate(
  slug: string,
  load: (slug: string) => Promise<Debate> = fetchDebate,
): DebateState {
  const [answer, setAnswer] = useState<{
    slug: string
    state: DebateState
  } | null>(null)

  useEffect(() => {
    // If the page goes away before an answer arrives, the answer is ignored.
    let isStillWanted = true

    load(slug)
      .then((debate) => {
        if (isStillWanted) {
          setAnswer({ slug, state: { status: 'ready', debate } })
        }
      })
      .catch((error: Error) => {
        if (isStillWanted) {
          setAnswer({
            slug,
            state: { status: 'error', message: error.message },
          })
        }
      })

    return () => {
      isStillWanted = false
    }
  }, [slug, load])

  return answer?.slug === slug ? answer.state : { status: 'loading' }
}
