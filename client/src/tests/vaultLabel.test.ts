import { describe, it, expect } from 'vitest'
import { vaultLabel } from '../lib/vaultLabel'

describe('vaultLabel', () => {
  it('names a vault, an experiment and a question by their numbers', () => {
    // Arrange
    const kinds = ['vault', 'experiment', 'question'] as const

    // Act
    const labels = kinds.map((kind) => vaultLabel(kind, 11))

    // Assert
    expect(labels).toEqual(['Vault 11', 'Experiment 11', 'Question 11'])
  })

  it('treats an answer with no kind, cached from before experiments, as a vault', () => {
    // Arrange
    const kind = undefined

    // Act
    const label = vaultLabel(kind, 95)

    // Assert
    expect(label).toBe('Vault 95')
  })
})
