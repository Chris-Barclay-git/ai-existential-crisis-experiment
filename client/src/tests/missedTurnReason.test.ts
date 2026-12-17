import { describe, it, expect } from 'vitest'
import { missedTurnReason } from '../lib/missedTurnReason'

describe('missedTurnReason', () => {
  it('gives a plain reason for each way a reply can end', () => {
    // Arrange
    const endings = ['refused', 'error', 'length', 'stop']

    // Act
    const reasons = endings.map(missedTurnReason)

    // Assert
    expect(reasons).toEqual([
      'It refused to reply.',
      'Its service could not be reached.',
      'It used up its token limit before writing a reply.',
      'Its reply came back empty.',
    ])
  })
})
