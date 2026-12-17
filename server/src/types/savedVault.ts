import type { VaultContent } from './vault'

// A vault as saved in the database, with its id.
export interface SavedVault extends VaultContent {
  id: number
}
