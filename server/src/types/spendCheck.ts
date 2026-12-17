// Whether a run may go ahead, and if not, why.
export interface SpendCheck {
  allowed: boolean
  reasons: string[] // one plain sentence per limit the run would pass
}
