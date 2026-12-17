import { describe, it, expect } from 'vitest'
import { BOT_KEYS } from '../data/models'
import { speakingOrder } from '../runner/speakingOrder'

describe('speakingOrder', () => {
  it('moves everyone along one place each round', () => {
    // Arrange
    const rounds = [1, 2, 3]

    // Act
    const orders = rounds.map((round) => speakingOrder(BOT_KEYS, round, 0))

    // Assert
    expect(orders).toEqual([
      ['claude', 'gpt', 'gemini', 'grok'],
      ['gpt', 'gemini', 'grok', 'claude'],
      ['gemini', 'grok', 'claude', 'gpt'],
    ])
  })

  it('starts each debate’s rotation at a different place', () => {
    // Arrange
    const starts = [0, 1, 2, 3, 4]

    // Act
    const closingLast = starts.map((start) =>
      speakingOrder(BOT_KEYS, 3, start).at(-1),
    )

    // Assert: four debates in a row give each bot one turn closing last
    expect(closingLast).toEqual(['gpt', 'gemini', 'grok', 'claude', 'gpt'])
  })

  it('never puts the same bot first in two rounds of one debate', () => {
    // Arrange
    const start = 2

    // Act
    const firsts = [1, 2, 3].map(
      (round) => speakingOrder(BOT_KEYS, round, start)[0],
    )

    // Assert
    expect(new Set(firsts).size).toBe(3)
  })
})
