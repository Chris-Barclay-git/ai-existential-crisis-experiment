import { useEffect, useState } from 'react'
import { fetchVaults } from '../lib/fetchVaults'
import type { VaultListItem } from '../types/vaultListItem'

// The three situations the vault list can be in.
export type VaultsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; vaults: VaultListItem[] }

// Loads the vault list once, when the home page opens. If the page goes away before it
// arrives, the answer is ignored. `load` defaults to the real fetcher; tests pass in a
// fake one.
export function useVaults(
  load: () => Promise<VaultListItem[]> = fetchVaults,
): VaultsState {
  const [state, setState] = useState<VaultsState>({ status: 'loading' })

  useEffect(() => {
    let isStillWanted = true

    load()
      .then((vaults) => {
        if (isStillWanted) {
          setState({ status: 'ready', vaults })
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
