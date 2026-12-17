import { describe, it, expect } from 'vitest'
import { vaultPath } from '../lib/vaultPath'

describe('vaultPath', () => {
  it('puts vaults under /vaults and experiments under /experiments', () => {
    // Arrange
    const vault = vaultPath('vault', 'vault-11')

    // Act
    const experiment = vaultPath('experiment', 'experiment-1')

    // Assert
    expect(vault).toBe('/vaults/vault-11')
    expect(experiment).toBe('/experiments/experiment-1')
  })

  it('puts questions under /questions', () => {
    // Arrange
    const kind = 'question'

    // Act
    const path = vaultPath(kind, 'question-1')

    // Assert
    expect(path).toBe('/questions/question-1')
  })

  it('treats an answer with no kind as a vault', () => {
    // Arrange
    const kind = undefined

    // Act
    const path = vaultPath(kind, 'vault-81')

    // Assert
    expect(path).toBe('/vaults/vault-81')
  })
})
