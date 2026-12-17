import type { ModelSetName } from './models'
import type { VaultKind } from './vaultKind'

// The few facts about a debate the publishing commands check and report.
export interface DebateSummary {
  id: number
  vaultKind: VaultKind
  vaultNumber: number
  status: 'running' | 'draft' | 'published'
  setName: ModelSetName
  featured: boolean
  promptVersion: string
}
