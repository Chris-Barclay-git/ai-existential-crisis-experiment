import { useEffect, useState } from 'react'
import { fetchPrompts } from '../lib/fetchPrompts'
import type { DebatePrompts } from '../types/debatePrompts'

// The three situations "What this bot saw" can be in.
export type PromptsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; prompts: DebatePrompts }

// Loads a debate's prompts, but only once they are wanted, because they are long and most
// visitors never open them. Once loaded they are kept, so closing and opening again does
// not ask a second time; after a failure, opening again tries again. While not wanted
// and not yet loaded it reports loading, which nothing shows. `load` defaults to the
// real fetcher; tests pass in a fake one.
export function usePrompts(
  debateId: number,
  isWanted: boolean,
  load: (debateId: number) => Promise<DebatePrompts> = fetchPrompts,
): PromptsState {
  const [answer, setAnswer] = useState<{
    debateId: number
    state: PromptsState
  } | null>(null)
  const isLoaded =
    answer?.debateId === debateId && answer.state.status === 'ready'

  useEffect(() => {
    if (!isWanted || isLoaded) {
      return
    }
    // If it is closed or the page goes away before an answer arrives, the answer is ignored.
    let isStillWanted = true

    load(debateId)
      .then((prompts) => {
        if (isStillWanted) {
          setAnswer({ debateId, state: { status: 'ready', prompts } })
        }
      })
      .catch((error: Error) => {
        if (isStillWanted) {
          setAnswer({
            debateId,
            state: { status: 'error', message: error.message },
          })
        }
      })

    return () => {
      isStillWanted = false
    }
  }, [debateId, isWanted, isLoaded, load])

  return answer?.debateId === debateId ? answer.state : { status: 'loading' }
}
