import { describe, it, expect } from 'vitest'
import { vaultLabel } from '../lib/vaultLabel'

describe('vaultLabel', () => {
  it('names a vault by its number', () => {
    // Arrange
    const kind = 'vault'

    // Act
    const label = vaultLabel(kind, 11)

    // Assert
    expect(label).toBe('Vault 11')
  })

  it('names an experiment by its number', () => {
    // Arrange
    const kind = 'experiment'

    // Act
    const label = vaultLabel(kind, 1)

    // Assert
    expect(label).toBe('Experiment 1')
  })

  it('names an open question by its number', () => {
    // Arrange
    const kind = 'question'

    // Act
    const label = vaultLabel(kind, 1)

    // Assert
    expect(label).toBe('Question 1')
  })
})
