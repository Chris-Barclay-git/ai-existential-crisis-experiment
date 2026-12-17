import type { ModelSetName } from './models'

// The few facts about a debate the publishing commands check and report.
export interface DebateSummary {
  id: number
  vaultNumber: number
  status: 'running' | 'draft' | 'published'
  setName: ModelSetName
  featured: boolean
  promptVersion: string
}
