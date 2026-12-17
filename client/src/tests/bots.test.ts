import { describe, it, expect } from 'vitest'
import { BOTS } from '../data/bots'
import { contrastRatio } from '../lib/contrastRatio'

describe('BOTS', () => {
  it('gives each of the four bots a name, a colour and two-letter initials', () => {
    // Arrange
    const bots = Object.entries(BOTS)

    // Act
    const keys = bots.map(([key]) => key)

    // Assert
    expect(keys).toEqual(['claude', 'gpt', 'gemini', 'grok'])
    for (const [, look] of bots) {
      expect(look.name.length).toBeGreaterThan(0)
      expect(look.colour).toMatch(/^#[0-9a-f]{6}$/)
      expect(look.initials).toHaveLength(2)
    }
  })

  it('gives every bot a colour that white text meets WCAG AA contrast on', () => {
    // Arrange
    const colours = Object.values(BOTS).map((look) => look.colour)

    // Act
    const ratios = colours.map((colour) => contrastRatio(colour, '#ffffff'))

    // Assert
    for (const ratio of ratios) {
      expect(ratio).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('gives every bot its own colour and initials', () => {
    // Arrange
    const looks = Object.values(BOTS)

    // Act
    const colours = new Set(looks.map((look) => look.colour))
    const initials = new Set(looks.map((look) => look.initials))

    // Assert
    expect(colours.size).toBe(4)
    expect(initials.size).toBe(4)
  })
})
