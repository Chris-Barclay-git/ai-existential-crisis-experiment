import { describe, it, expect } from 'vitest'
import { DEBATE_HIGHLIGHTS } from '../data/debateHighlights'
import { BOT_NAMES } from '../data/models'

const NAMES = Object.values(BOT_NAMES)

describe('DEBATE_HIGHLIGHTS', () => {
  it('has three points for each published debate: Vaults 11, 81, 95, 27, 34 and 114, Experiments 1 to 4, and Questions 1 to 5', () => {
    // Arrange
    const debates = Object.keys(DEBATE_HIGHLIGHTS)

    // Act
    const counts = Object.values(DEBATE_HIGHLIGHTS).map(
      (points) => points.length,
    )

    // Assert
    expect(debates).toEqual([
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
    ])
    expect(counts.every((count) => count === 3)).toBe(true)
  })

  it('gives every point a title and text that names at least two of the bots', () => {
    // Arrange
    const points = Object.values(DEBATE_HIGHLIGHTS).flat()

    // Act
    const problems = points.filter(
      ({ title, text }) =>
        title.trim() === '' ||
        NAMES.filter((name) => text.includes(name)).length < 2,
    )

    // Assert
    expect(problems).toEqual([])
  })

  it('names no model but the four bots, and never a vault, experiment or question number', () => {
    // Arrange
    const text = JSON.stringify(DEBATE_HIGHLIGHTS)

    // Act
    const mentions = text.match(
      /DeepSeek|Vault \d+|Experiment \d+|Question \d+/g,
    )

    // Assert
    expect(mentions).toBeNull()
  })
})
